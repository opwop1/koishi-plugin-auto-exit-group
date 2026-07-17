var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  Config: () => Config,
  apply: () => apply,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_koishi = require("koishi");
var name = "auto-exit-group";
var logger = new import_koishi.Logger(name);
var Config = import_koishi.Schema.object({
  allowedGroups: import_koishi.Schema.array(String).default([]).description("允许保留的群号列表（白名单）"),
  interval: import_koishi.Schema.number().default(60).min(1).description("检查间隔时间（分钟）"),
  enabled: import_koishi.Schema.boolean().default(true).description("是否启用自动退群功能")
});
function apply(ctx, config) {
  const allowedSet = new Set(config.allowedGroups.map((g) => String(g)));
  async function checkAndExit() {
    if (!config.enabled) {
      logger.info("自动退群功能已禁用");
      return;
    }
    logger.info("开始检查群列表...");
    for (const bot of ctx.bots) {
      try {
        if (!bot.platform.startsWith("onebot")) {
          continue;
        }
        logger.info(`正在检查 bot: ${bot.selfId}`);
        const groupList = await bot.internal.getGroupList();
        for (const group of groupList) {
          const groupId = String(group.group_id);
          if (!allowedSet.has(groupId)) {
            try {
              logger.info(`退出群 ${groupId} (${group.group_name})`);
              await bot.internal.setGroupLeave(groupId);
            } catch (e) {
              logger.error(`退出群 ${groupId} 失败:`, e);
            }
          }
        }
      } catch (e) {
        logger.error(`检查 bot ${bot.selfId} 的群列表失败:`, e);
      }
    }
    logger.info("群列表检查完成");
  }
  __name(checkAndExit, "checkAndExit");
  ctx.on("ready", () => {
    checkAndExit();
  });
  const intervalMs = config.interval * 60 * 1e3;
  ctx.setInterval(checkAndExit, intervalMs);
  ctx.command("auto-exit/check", "手动检查并退出不在白名单的群").alias("检查群列表").action(async ({ session }) => {
    await checkAndExit();
    return "检查完成";
  });
  ctx.command("auto-exit/whitelist", "查看当前白名单群列表").alias("查看白名单").action(() => {
    if (allowedSet.size === 0) {
      return "当前白名单为空，所有群都会被退出";
    }
    return `当前白名单群号:
${[...allowedSet].join("\n")}`;
  });
}
__name(apply, "apply");
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  Config,
  apply,
  name
});
