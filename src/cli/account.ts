import type { CliGateway } from './gateway.ts'
import { creatorCliError, creatorRemoteError } from '../creator/errors.ts'

export interface WechatAccount {
  name: string
  appid: string
}

export async function currentWechatAccount(gateway: CliGateway, signal: AbortSignal): Promise<WechatAccount> {
  const response = await gateway.run(['config', 'wechat-accounts', '--json'], { signal })
  if (!response.success) throw creatorCliError(response)
  const current = response.data?.current
  if (!current || typeof current !== 'object' || !('appid' in current) || typeof current.appid !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/u.test(current.appid)
    || !('name' in current) || typeof current.name !== 'string' || current.name.length > 128 || /[\u0000-\u001f\u007f]/u.test(current.name)) {
    throw creatorRemoteError(undefined, 'WECHAT_CONFIG_REQUIRED')
  }
  return { name: current.name, appid: current.appid }
}

export function accountFlags(account: WechatAccount): string[] {
  return account.name ? ['--wechat-account', account.name] : []
}

export async function assertWechatAccount(gateway: CliGateway, account: WechatAccount, signal: AbortSignal): Promise<void> {
  const current = await currentWechatAccount(gateway, signal)
  if (current.appid !== account.appid || current.name !== account.name) {
    throw creatorRemoteError(undefined, 'WECHAT_ACCOUNT_CHANGED')
  }
}

/** Check local configuration before recording an attempt to write to WeChat. */
export async function assertWechatConfigured(gateway: CliGateway, signal: AbortSignal): Promise<void> {
  const response = await gateway.run(['doctor', '--json'], { signal })
  if (!response.success) throw creatorCliError(response)
  const checks = response.data?.checks
  const check = Array.isArray(checks) ? checks.find(value => value?.id === 'wechat.config') : undefined
  if (check?.status === 'warn' || check?.status === 'fail') {
    throw creatorRemoteError(undefined, 'WECHAT_CONFIG_REQUIRED')
  }
  if (check?.status !== 'pass') throw creatorRemoteError(undefined, 'CLI_UNAVAILABLE')
}
