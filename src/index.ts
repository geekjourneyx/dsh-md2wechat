/**
 * Production assembly for the standalone dsh-md2wechat plugin.
 * @module @geekjourneyx/dsh-md2wechat
 */

import type {} from '@deepseek-ai/dsh-system-prompt'
import type { Context } from '@deepseek-ai/cordis'
import { CreatorService } from './creator/service.ts'
import { creatorOperations } from './creator/runtime.ts'
import { createOperationTurnRunner } from './creator/operation-turn.ts'
import { createOpenWorkspaceTool, createProposeChangesTool, createImportCreatorImageTool, createGenerateCreatorImagesTool } from './creator/tool.ts'
import { CreatorRemote } from './creator/remote.ts'
import type { CliEnvelope } from './cli/protocol.ts'
import { createCliGateway } from './cli/gateway.ts'
import { resolveConfig } from './config.ts'
import type { Config as PluginConfig } from './config.ts'
import { createDraftTool } from './tools/create-draft.ts'
import { createDoctorTool } from './tools/doctor.ts'
import { createExportTool } from './tools/export.ts'
import { createGenerateImagesTool } from './tools/generate-images.ts'
import { createImproveArticleTool } from './tools/improve-article.ts'
import { createPlanImagesTool } from './tools/plan-images.ts'
import { createPreviewTool } from './tools/preview.ts'
import { createStartArticleTool } from './tools/start-article.ts'
import { ArtifactStore } from './workspace/artifact-store.ts'
import { DraftStateStore } from './workspace/draft.ts'
import { ImagePlanStateStore } from './workspace/image-plan-state.ts'

export { Config } from './config.ts'

/** Cordis plugin name used in lifecycle diagnostics. */
export const name = 'dsh-md2wechat'

/** DSH services required before the plugin can activate. */
export const inject = ['tools', 'subprocess', 'fs', 'approval', 'jobs', 'systemPrompt', 'sandboxPolicy'] as const

const SAFE_AUDIT_MESSAGES = new Set([
  'article preview operation history could not be recorded',
  'WeChat draft operation history could not be recorded',
  'md2wechat image audit record failed after committed result',
])

const FALLBACK_AUDIT_MESSAGE = 'md2wechat audit record could not be written'

/**
 * Validate the external CLI, assemble all configured tools, and register one workflow prompt.
 * @param ctx - Cordis context carrying the injected DSH services.
 * @param input - Host configuration with an absolute external CLI path.
 * @returns completion after fail-loud activation and lifecycle-owned registration.
 */
export async function apply(ctx: Context, input: PluginConfig): Promise<void> {
  const config = resolveConfig(input)
  const workspace = process.cwd()
  const gateway = createCliGateway(ctx, config)
  const store = new ArtifactStore(ctx.fs, workspace, config.artifactsDir)
  const imagePlanState = new ImagePlanStateStore(config.stateDir)
  const draftState = new DraftStateStore(config.stateDir)
  const reportAuditFailure = createAuditReporter(ctx)

  const activation = new AbortController()
  ctx.on('internal/plugin', (fiber) => {
    if (fiber === ctx.fiber && fiber.uid === null) {
      activation.abort(new Error('md2wechat plugin activation cancelled'))
    }
  })
  ctx.effect(
    () => () => activation.abort(new Error('md2wechat plugin activation cancelled')),
    'dsh-md2wechat: activation cancellation',
  )

  assertReadyProbe('version', await gateway.run(['version', '--json'], { signal: activation.signal }))
  assertReadyProbe('capabilities', await gateway.run(['capabilities', '--json'], { signal: activation.signal }))
  activation.signal.throwIfAborted()

  const previewDependencies = {
    gateway,
    store,
    approval: ctx.approval,
    previewTheme: config.previewTheme,
    previewFontSize: config.previewFontSize,
    previewBackgroundType: config.previewBackgroundType,
  }

  const tools = [
    createDoctorTool({ gateway }),
    createStartArticleTool({ fs: ctx.fs, workspace, store, gateway }),
    createImproveArticleTool({ gateway, store }),
    createPlanImagesTool({ gateway, store, state: imagePlanState }),
    createPreviewTool({ ...previewDependencies, reportAuditFailure }),
    createExportTool(previewDependencies),
  ]

  if (config.enableWechatWriteTools) {
    tools.push(createDraftTool({
      ...previewDependencies,
      state: draftState,
      imagePlanState,
      reportAuditFailure,
    }))
    if (config.enableFallbackImageTool) {
      tools.push(createGenerateImagesTool({
        gateway,
        store,
        state: imagePlanState,
        approval: ctx.approval,
        jobs: ctx.jobs,
        imageJobTimeoutMs: config.imageJobTimeoutMs,
        imageMaxBytes: config.imageMaxBytes,
        imageMaxRedirects: config.imageMaxRedirects,
        imageAcquisitionTimeoutMs: config.imageAcquisitionTimeoutMs,
        reportAuditFailure,
      }))
    }
  }

  const turns = createOperationTurnRunner(ctx)
  const creator = new CreatorService(creatorOperations(ctx, config, gateway, reportAuditFailure, turns, imagePlanState, draftState), config.previewTheme, config.artifactsDir, config.enableWechatWriteTools)
  ctx.plugin(CreatorRemote, creator)
  tools.push(createOpenWorkspaceTool(creator), createProposeChangesTool(creator), createImportCreatorImageTool(creator))
  if (config.enableWechatWriteTools && config.enableFallbackImageTool) tools.push(createGenerateCreatorImagesTool(creator))

  const primary = new Set(['md2wechat_open_workspace', 'md2wechat_propose_changes', 'md2wechat_import_creator_image', 'md2wechat_generate_creator_images'])
  for (const tool of tools) ctx.tools.register(primary.has(tool.name) ? tool : { ...tool, deferLoading: true })
  ctx.systemPrompt.section({
    name: 'tool:md2wechat',
    order: 120,
    text: workflowPrompt(config.enableWechatWriteTools, config.enableFallbackImageTool),
  })
}

function assertReadyProbe(name: 'version' | 'capabilities', response: CliEnvelope): void {
  const hasNextAction = response.next_actions !== undefined && response.next_actions.length > 0
  if (!response.success || response.status !== 'completed' || response.retryable
    || response.error !== undefined || response.error_details !== undefined || hasNextAction) {
    throw new Error(`md2wechat ${name} probe did not report ready`)
  }
}

function workflowPrompt(writeEnabled: boolean, fallbackEnabled: boolean): string {
  const lines = [
    'Keep article creation in the current conversation. Write the article with the user, then call md2wechat_open_workspace with the complete markdown to show its article card. For an existing file, resolve sourcePath yourself; never ask the author to type paths, choose sessions or recover versions. The card opens preview and adjustments beside the conversation. The separate entry is article history, not the main writing flow. Theme, title, images and draft confirmation belong to this same article. Never ask the author to orchestrate a tool chain.',
    'For setup, use md2wechat doctor and md2wechat config init if the CLI is not configured. Guide the user to fill their local CLI configuration without asking them to paste secret values in chat. Do not configure DSH credential references for md2wechat.',
    'Only propose changes for a pending workspace request. Never silently rewrite source files. Treat the displayed signed preview as the review boundary; after final material preparation, review that exact final HTML again.',
    'Legacy low-level tools are retained for explicit compatibility or diagnostics, not the default creator experience.',
  ]
  if (writeEnabled) {
    lines.push('Saving a WeChat draft requires explicit native confirmation and approval. It creates an unpublished draft and never publishes or mass-sends.')
    if (fallbackEnabled) lines.push('Prefer the current host image capability. md2wechat_generate_creator_images is fallback only and uploads every generated candidate to WeChat material storage; disclose this and obtain its one-time approval.')
  }
  return lines.join('\n')
}

function createAuditReporter(ctx: Context): (message: string) => void {
  return (message): void => {
    const safeMessage = SAFE_AUDIT_MESSAGES.has(message) ? message : FALLBACK_AUDIT_MESSAGE
    try {
      if (typeof ctx.logger?.warn === 'function') {
        ctx.logger.warn(safeMessage)
        return
      }
    } catch {
      // The process warning below is the bounded fallback for an unavailable host logger.
    }
    try {
      process.emitWarning(safeMessage, { code: 'DSH_MD2WECHAT_AUDIT' })
    } catch {
      // Audit reporting must not revoke an already committed operation.
    }
  }
}

export { CreatorRemote } from './creator/remote.ts'
