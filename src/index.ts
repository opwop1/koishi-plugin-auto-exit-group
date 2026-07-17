import { Context, Schema, Logger, h } from 'koishi'

export const name = 'auto-exit-group'

const logger = new Logger(name)

export interface Config {
  // 允许的群号列表
  allowedGroups: string[]
  // 检查间隔时间（分钟）
  interval: number
  // 是否启用
  enabled: boolean
}

export const Config: Schema<Config> = Schema.object({
  allowedGroups: Schema.array(String)
    .default([])
    .description('允许保留的群号列表（白名单）'),
  interval: Schema.number()
    .default(60)
    .min(1)
    .description('检查间隔时间（分钟）'),
  enabled: Schema.boolean()
    .default(true)
    .description('是否启用自动退群功能'),
})

export function apply(ctx: Context, config: Config) {
  // 转换为 Set 便于快速查找
  const allowedSet = new Set(config.allowedGroups.map(g => String(g)))

  // 检查并退出不在白名单中的群
  async function checkAndExit() {
    if (!config.enabled) {
      logger.info('自动退群功能已禁用')
      return
    }

    logger.info('开始检查群列表...')

    // 获取所有 bot 实例
    for (const bot of ctx.bots) {
      try {
        // 只处理 onebot 平台的 bot
        if (!bot.platform.startsWith('onebot')) {
          continue
        }

        logger.info(`正在检查 bot: ${bot.selfId}`)

        // 获取群列表
        const groupList = await bot.internal.getGroupList()

        for (const group of groupList) {
          const groupId = String(group.group_id)

          // 如果群不在白名单中，退出
          if (!allowedSet.has(groupId)) {
            try {
              logger.info(`退出群 ${groupId} (${group.group_name})`)
              await bot.internal.setGroupLeave(groupId)
            } catch (e) {
              logger.error(`退出群 ${groupId} 失败:`, e)
            }
          }
        }
      } catch (e) {
        logger.error(`检查 bot ${bot.selfId} 的群列表失败:`, e)
      }
    }

    logger.info('群列表检查完成')
  }

  // 启动时立即执行一次检查
  ctx.on('ready', () => {
    checkAndExit()
  })

  // 设置定时任务
  const intervalMs = config.interval * 60 * 1000
  ctx.setInterval(checkAndExit, intervalMs)

  // 提供手动检查命令
  ctx.command('auto-exit/check', '手动检查并退出不在白名单的群')
    .alias('检查群列表')
    .action(async ({ session }) => {
      await checkAndExit()
      return '检查完成'
    })

  // 提供查看当前白名单的命令
  ctx.command('auto-exit/whitelist', '查看当前白名单群列表')
    .alias('查看白名单')
    .action(() => {
      if (allowedSet.size === 0) {
        return '当前白名单为空，所有群都会被退出'
      }
      return `当前白名单群号:\n${[...allowedSet].join('\n')}`
    })
}