import type { MessageCatalog } from "../types";

export const p2Settings2Messages = {
  "bg.profile.balanced": { en: "Balanced", "zh-CN": "均衡" },
  "bg.profile.performance": { en: "Performance", "zh-CN": "高性能" },
  "bg.profile.batterySaver": { en: "Battery saver", "zh-CN": "省电" },
  "bg.profile.advanced": { en: "Advanced", "zh-CN": "高级" },
  "bg.profileDesc.balanced": {
    en: "Pauses probes for idle clients, locked hosts, or low power mode.",
    "zh-CN": "在客户端空闲、主机锁屏或低电量模式下暂停探测。",
  },
  "bg.profileDesc.performance": {
    en: "Allows scoped background probes while any subscribed client remains connected.",
    "zh-CN": "只要仍有已订阅的客户端保持连接，即允许按范围执行后台探测。",
  },
  "bg.profileDesc.batterySaver": {
    en: "Also pauses background probes when the host or client is on battery.",
    "zh-CN": "当主机或客户端使用电池供电时也会暂停后台探测。",
  },
  "bg.advancedDescription": {
    en: "Uses custom intervals. Shared policy: {policy}.",
    "zh-CN": "使用自定义间隔。共享策略：{policy}。",
  },
  "bg.override.pauseWhenHostLocked": {
    en: "Pause when host is locked",
    "zh-CN": "主机锁屏时暂停",
  },
  "bg.override.pauseWhenHostLowPower": {
    en: "Pause on host low power",
    "zh-CN": "主机低电量时暂停",
  },
  "bg.override.pauseWhenClientLowPower": {
    en: "Pause on client low power",
    "zh-CN": "客户端低电量时暂停",
  },
  "bg.override.pauseWhenOnBattery": {
    en: "Pause on battery",
    "zh-CN": "使用电池时暂停",
  },
  "bg.dialog.title": { en: "Background Activity", "zh-CN": "后台活动" },
  "bg.dialog.description": {
    en: "Tune the shared power policy and the background intervals that feed it.",
    "zh-CN": "调整共享电源策略及其关联的后台轮询间隔。",
  },
  "bg.dialog.sharedPolicyTitle": { en: "Shared policy", "zh-CN": "共享策略" },
  "bg.dialog.sharedPolicyDescription": {
    en: "Controls whether background work may run after a subscribed interval fires.",
    "zh-CN": "控制在已订阅的间隔触发后，是否允许运行后台任务。",
  },
  "bg.dialog.sharedPolicyAriaLabel": {
    en: "Shared background policy",
    "zh-CN": "共享后台策略",
  },
  "bg.dialog.gitFetchDescription": {
    en: "Refresh remote branch status in the background.",
    "zh-CN": "在后台刷新远程分支状态。",
  },
  "bg.dialog.gitFetchFieldLabel": {
    en: "Git fetch interval",
    "zh-CN": "Git 拉取间隔",
  },
  "bg.dialog.seconds": { en: "seconds", "zh-CN": "秒" },
  "bg.dialog.providerHealthTitle": {
    en: "Provider health interval",
    "zh-CN": "Provider 健康检查间隔",
  },
  "bg.dialog.providerHealthDescription": {
    en: "Refresh provider availability, versions, and auth state. Model catalog updates follow Provider update checks.",
    "zh-CN": "刷新 Provider 的可用性、版本和认证状态。模型目录更新跟随 Provider 更新检查。",
  },
  "bg.dialog.providerHealthFieldLabel": {
    en: "provider health interval",
    "zh-CN": "Provider 健康检查间隔",
  },
  "bg.dialog.hostPowerTitle": { en: "Host power monitor", "zh-CN": "主机电源监控" },
  "bg.dialog.hostPowerDescription": {
    en: "Poll host power state while clients are active.",
    "zh-CN": "在客户端处于活跃状态时轮询主机电源状态。",
  },
  "bg.dialog.hostPowerFieldLabel": {
    en: "active host power interval",
    "zh-CN": "活跃状态主机电源检查间隔",
  },
  "bg.dialog.idleHostTitle": { en: "Idle host monitor", "zh-CN": "空闲主机监控" },
  "bg.dialog.idleHostDescription": {
    en: "Poll host power state when no foreground client is active.",
    "zh-CN": "当没有前台客户端活跃时轮询主机电源状态。",
  },
  "bg.dialog.idleHostFieldLabel": {
    en: "idle host power interval",
    "zh-CN": "空闲状态主机电源检查间隔",
  },
  "bg.dialog.resetAll": { en: "Reset all", "zh-CN": "全部重置" },
  "bg.dialog.done": { en: "Done", "zh-CN": "完成" },
  "bg.row.policyTooltip": {
    en: "This shared policy gates background work such as Git refreshes and provider health probes after their individual intervals elapse.",
    "zh-CN":
      "此共享策略会在各自的间隔到期后，控制 Git 刷新和 Provider 健康探测等后台任务是否执行。",
  },
  "bg.row.resetLabel": { en: "background activity", "zh-CN": "后台活动" },
  "bg.row.profileAriaLabel": {
    en: "Background activity profile",
    "zh-CN": "后台活动模式",
  },
  "bg.row.mixed": { en: "Mixed", "zh-CN": "混合" },
  "bg.row.advancedOneEnvironment": {
    en: "{label} (one environment)",
    "zh-CN": "{label}（仅限单一环境）",
  },
  "bg.row.configureAriaLabel": {
    en: "Configure advanced background activity",
    "zh-CN": "配置高级后台活动",
  },
  "bg.row.configureTooltip": {
    en: "Configure background activity",
    "zh-CN": "配置后台活动",
  },

  "chatgpt.title": { en: "Reconnect ChatGPT", "zh-CN": "重新连接 ChatGPT" },
  "chatgpt.description": {
    en: "On OpenAI, sign in with the account you choose here.",
    "zh-CN": "在 OpenAI 页面中，请使用此处选择的账号登录。",
  },
  "chatgpt.radioGroupAriaLabel": {
    en: "ChatGPT account to connect",
    "zh-CN": "要连接的 ChatGPT 账号",
  },
  "chatgpt.useDifferentAccount": {
    en: "Use a different account",
    "zh-CN": "使用其他账号",
  },
  "chatgpt.removeConnection": { en: "Remove connection", "zh-CN": "移除连接" },

  "connections.showingAccessFor": {
    en: "Showing access for",
    "zh-CN": "当前查看访问权限的环境",
  },
  "connections.environmentAriaLabel": { en: "Environment", "zh-CN": "环境" },
  "connections.offline": { en: "Offline", "zh-CN": "离线" },
  "connections.error.updateNetworkExposure": {
    en: "Failed to update network exposure.",
    "zh-CN": "更新网络开放设置失败。",
  },
  "connections.toast.updateNetworkAccessErrorTitle": {
    en: "Could not update network access",
    "zh-CN": "无法更新网络访问",
  },
  "connections.error.configureTailscale": {
    en: "Failed to configure Tailscale HTTPS.",
    "zh-CN": "配置 Tailscale HTTPS 失败。",
  },
  "connections.toast.setupTailscaleErrorTitle": {
    en: "Could not set up Tailscale HTTPS",
    "zh-CN": "无法配置 Tailscale HTTPS",
  },
  "connections.error.disableTailscale": {
    en: "Failed to disable Tailscale HTTPS.",
    "zh-CN": "禁用 Tailscale HTTPS 失败。",
  },
  "connections.toast.disableTailscaleErrorTitle": {
    en: "Could not disable Tailscale HTTPS",
    "zh-CN": "无法禁用 Tailscale HTTPS",
  },
  "connections.error.revokePairingLink": {
    en: "Failed to revoke pairing link.",
    "zh-CN": "撤销配对链接失败。",
  },
  "connections.toast.revokePairingLinkErrorTitle": {
    en: "Could not revoke pairing link",
    "zh-CN": "无法撤销配对链接",
  },
  "connections.error.revokeClientAccess": {
    en: "Failed to revoke client access.",
    "zh-CN": "撤销客户端访问权限失败。",
  },
  "connections.toast.revokeClientAccessErrorTitle": {
    en: "Could not revoke client access",
    "zh-CN": "无法撤销客户端访问权限",
  },
  "connections.toast.revokedOneOtherClient": {
    en: "Revoked 1 other client",
    "zh-CN": "已撤销 1 个其他客户端",
  },
  "connections.toast.revokedOtherClients": {
    en: "Revoked {count} clients",
    "zh-CN": "已撤销 {count} 个客户端",
  },
  "connections.toast.revokedOtherClientsDescription": {
    en: "Other paired clients will need a new pairing link before reconnecting.",
    "zh-CN": "其他已配对的客户端需要新的配对链接才能重新连接。",
  },
  "connections.error.revokeOtherClients": {
    en: "Failed to revoke other clients.",
    "zh-CN": "撤销其他客户端失败。",
  },
  "connections.toast.revokeOtherClientsErrorTitle": {
    en: "Could not revoke other clients",
    "zh-CN": "无法撤销其他客户端",
  },
  "connections.error.switchBackendOn": {
    en: "Failed to switch the backend on.",
    "zh-CN": "开启后端失败。",
  },
  "connections.error.switchBackendOff": {
    en: "Failed to switch the backend off.",
    "zh-CN": "关闭后端失败。",
  },
  "connections.toast.switchBackendOnErrorTitle": {
    en: "Could not switch backend on",
    "zh-CN": "无法开启后端",
  },
  "connections.toast.switchBackendOffErrorTitle": {
    en: "Could not switch backend off",
    "zh-CN": "无法关闭后端",
  },
  "connections.error.removeBackend": {
    en: "Failed to remove backend.",
    "zh-CN": "移除后端失败。",
  },
  "connections.toast.removeBackendErrorTitle": {
    en: "Could not remove backend",
    "zh-CN": "无法移除后端",
  },
  "connections.confirm.removeSavedBackend": {
    en: "Remove {label} from this device?\nThis forgets its pairing, credentials, and cached threads here. Switch it off instead to keep it saved.",
    "zh-CN":
      "要从此设备移除 {label} 吗？\n此操作会清除本机上该环境的配对信息、凭据和缓存会话。如需保留配置，请将其关闭而不是移除。",
  },
  "connections.aria.enableNetworkAccess": {
    en: "Enable network access",
    "zh-CN": "启用网络访问",
  },
  "connections.error.updateWslBackend": {
    en: "Failed to update WSL backend.",
    "zh-CN": "更新 WSL 后端失败。",
  },
  "connections.toast.changeWslBackendErrorTitle": {
    en: "Could not change WSL backend",
    "zh-CN": "无法更改 WSL 后端",
  },
  "connections.wsl.loadErrorDescription": {
    en: "Couldn't load the WSL backend state.",
    "zh-CN": "无法加载 WSL 后端状态。",
  },
  "connections.wsl.retrying": { en: "Retrying…", "zh-CN": "重试中…" },
  "connections.wsl.retry": { en: "Retry", "zh-CN": "重试" },
  "connections.wsl.unavailableDescription": {
    en: "WSL is unavailable, so Windows is running instead. Turn WSL off to clear this preference.",
    "zh-CN": "WSL 不可用，当前正在使用 Windows 后端运行。请关闭 WSL 以清除此偏好设置。",
  },
  "connections.wsl.switchToWindows": {
    en: "Switch to Windows",
    "zh-CN": "切换到 Windows",
  },
  "connections.wsl.off": { en: "Off", "zh-CN": "关闭" },
  "connections.wsl.defaultDistro": { en: "Default distro", "zh-CN": "默认发行版" },
  "connections.wsl.runAlongsideDescription": {
    en: "Run the selected WSL distro alongside Windows. Projects remain on their current filesystem.",
    "zh-CN": "在 Windows 之外同时运行所选的 WSL 发行版。项目仍保留在其当前文件系统中。",
  },
  "connections.wsl.preflightError": {
    en: "WSL backend couldn't start: {error}",
    "zh-CN": "WSL 后端无法启动：{error}",
  },
  "connections.wsl.ariaLabel": { en: "WSL backend", "zh-CN": "WSL 后端" },
  "connections.wsl.distroDefaultSuffix": {
    en: "{name} (default)",
    "zh-CN": "{name}（默认）",
  },
  "connections.wsl.wslOnlyTitle": { en: "WSL only", "zh-CN": "仅使用 WSL" },
  "connections.wsl.wslOnlyDescription": {
    en: "Run only the WSL backend. AgentRouter restarts when this changes.",
    "zh-CN": "仅运行 WSL 后端。更改此设置后 AgentRouter 将重新启动。",
  },
  "connections.wsl.wslOnlyAriaLabel": { en: "Run WSL only", "zh-CN": "仅运行 WSL" },
  "connections.tailscale.description": {
    en: "Use Tailscale Serve to expose this backend through a MagicDNS HTTPS URL.",
    "zh-CN": "使用 Tailscale Serve 通过 MagicDNS HTTPS URL 开放此后端。",
  },
  "connections.tailscale.enableAriaLabel": {
    en: "Enable Tailscale HTTPS",
    "zh-CN": "启用 Tailscale HTTPS",
  },
  "connections.network.reachableAt": {
    en: "Reachable at {url}",
    "zh-CN": "可通过 {url} 访问",
  },
  "connections.network.exposedAllWithHost": {
    en: "Exposed on all interfaces. Pairing links use {host}.",
    "zh-CN": "已在所有网络接口上开放。配对链接将使用 {host}。",
  },
  "connections.network.exposedAll": {
    en: "Exposed on all interfaces.",
    "zh-CN": "已在所有网络接口上开放。",
  },
  "connections.network.limitedToMachine": {
    en: "Limited to this machine.",
    "zh-CN": "仅限本机访问。",
  },
  "connections.loading": { en: "Loading…", "zh-CN": "加载中…" },
  "connections.network.cannotViewOrChange": {
    en: "This connection cannot view or change network exposure.",
    "zh-CN": "此连接无法查看或更改网络开放设置。",
  },
  "connections.network.remoteAlreadyConfigured": {
    en: "Remote access is already configured. Change network exposure where the server starts.",
    "zh-CN": "远程访问已配置。请在启动服务器的位置更改网络开放设置。",
  },
  "connections.network.loopbackOnly": {
    en: "Only this machine can connect. Restart with a non-loopback host for remote pairing.",
    "zh-CN": "仅本机可连接。如需远程配对，请使用非回环主机地址重启服务器。",
  },
  "connections.network.unavailable": {
    en: "Network exposure information is unavailable.",
    "zh-CN": "无法获取网络开放信息。",
  },
  "connections.network.disabledTooltip": {
    en: "Network exposure changes restart the backend and must be controlled where the server process is launched.",
    "zh-CN": "更改网络开放设置会重启后端，必须在启动服务器进程的位置进行控制。",
  },
  "connections.thisMachine": { en: "This machine", "zh-CN": "本机" },
  "connections.primaryEnvironment": { en: "Primary environment", "zh-CN": "主环境" },
  "connections.moreActionsForMachine": {
    en: "More actions for this machine",
    "zh-CN": "本机更多操作",
  },
  "connections.versionTitle": { en: "Version", "zh-CN": "版本" },
  "connections.serverLabelWithEnv": { en: "{label} server", "zh-CN": "{label} 服务器" },
  "connections.serverLabelFallback": { en: "server", "zh-CN": "服务器" },
  "connections.retryUpdate": { en: "Retry update", "zh-CN": "重试更新" },
  "connections.updateToVersion": { en: "Update to {version}", "zh-CN": "更新至 {version}" },
  "connections.permissions": { en: "Permissions", "zh-CN": "权限" },
  "connections.authorizedClientsTitle": { en: "Authorized clients", "zh-CN": "已授权客户端" },
  "connections.cannotViewAuthorizedClients": {
    en: "This connection can create access links but cannot view authorized clients.",
    "zh-CN": "此连接可以创建访问链接，但无法查看已授权的客户端。",
  },
  "connections.dialog.enableNetworkTitle": {
    en: "Enable network access?",
    "zh-CN": "启用网络访问？",
  },
  "connections.dialog.disableNetworkTitle": {
    en: "Disable network access?",
    "zh-CN": "禁用网络访问？",
  },
  "connections.dialog.enableNetworkDescription": {
    en: "Let your other devices connect to AgentRouter over the network. Pair devices to give them access. AgentRouter will restart.",
    "zh-CN":
      "允许你的其他设备通过网络连接到 AgentRouter。配对设备后即可授予访问权限。AgentRouter 将会重启。",
  },
  "connections.dialog.disableNetworkDescription": {
    en: "Devices connected over your local network will disconnect. Existing tunnels, such as T3 Connect or Tailscale HTTPS, keep working. AgentRouter will restart.",
    "zh-CN":
      "通过局域网连接的设备将会断开。现有的隧道（如 T3 Connect 或 Tailscale HTTPS）仍可继续使用。AgentRouter 将会重启。",
  },
  "connections.common.cancel": { en: "Cancel", "zh-CN": "取消" },
  "connections.common.restarting": { en: "Restarting…", "zh-CN": "正在重启…" },
  "connections.common.restartAndEnable": { en: "Restart and enable", "zh-CN": "重启并启用" },
  "connections.common.restartAndDisable": { en: "Restart and disable", "zh-CN": "重启并禁用" },
  "connections.wslDialog.turnOffAndSwitchTitle": {
    en: "Turn off WSL and switch back to Windows?",
    "zh-CN": "关闭 WSL 并切换回 Windows？",
  },
  "connections.wslDialog.disableTitle": {
    en: "Disable WSL backend?",
    "zh-CN": "禁用 WSL 后端？",
  },
  "connections.wslDialog.switchDistroTitle": {
    en: "Switch WSL distro?",
    "zh-CN": "切换 WSL 发行版？",
  },
  "connections.wslDialog.startTitle": {
    en: "Start the WSL backend",
    "zh-CN": "启动 WSL 后端",
  },
  "connections.wslDialog.runOnlyTitle": {
    en: "Run only the WSL backend?",
    "zh-CN": "仅运行 WSL 后端？",
  },
  "connections.wslDialog.reEnableWindowsTitle": {
    en: "Re-enable the Windows backend?",
    "zh-CN": "重新启用 Windows 后端？",
  },
  "connections.wslDialog.disableFromWslOnlyDesc": {
    en: "AgentRouter will restart on the Windows backend. Threads and projects opened against WSL stay safe inside the distro and become available again when you re-enable WSL.",
    "zh-CN":
      "AgentRouter 将重启并切换到 Windows 后端。在 WSL 中打开的会话和项目会安全保留在发行版中，重新启用 WSL 后即可再次访问。",
  },
  "connections.wslDialog.disableDesc": {
    en: "The WSL backend will stop. Threads and projects opened against WSL stay safe inside the distro, but they'll be unavailable in AgentRouter until you re-enable WSL.",
    "zh-CN":
      "WSL 后端将会停止。在 WSL 中打开的会话和项目会安全保留在发行版中，但在重新启用 WSL 前将无法在 AgentRouter 中访问。",
  },
  "connections.wslDialog.switchDistroDesc": {
    en: "AgentRouter will restart the WSL backend on the new distro. Sessions still running on the current distro will be interrupted.",
    "zh-CN": "AgentRouter 将在新的发行版上重启 WSL 后端。当前发行版中仍在运行的会话将会中断。",
  },
  "connections.wslDialog.enableDesc": {
    en: "Run the WSL backend alongside the Windows one, or stop the Windows backend and use only WSL? You can change this later from Settings.",
    "zh-CN":
      "要同时运行 WSL 后端与 Windows 后端，还是停止 Windows 后端并仅使用 WSL？你可以稍后在设置中更改。",
  },
  "connections.wslDialog.wslOnlyEnableDesc": {
    en: "AgentRouter will restart and start only the WSL backend. Your Windows-side projects won't be accessible until you turn this off again.",
    "zh-CN":
      "AgentRouter 将重启并仅启动 WSL 后端。在重新关闭此选项前，你的 Windows 侧项目将无法访问。",
  },
  "connections.wslDialog.wslOnlyDisableDesc": {
    en: "AgentRouter will restart and bring the Windows backend back up alongside WSL.",
    "zh-CN": "AgentRouter 将重启，并在 WSL 之外重新启动 Windows 后端。",
  },
  "connections.wslDialog.applying": { en: "Applying…", "zh-CN": "正在应用…" },
  "connections.wslDialog.useOnlyWsl": { en: "Use only WSL", "zh-CN": "仅使用 WSL" },
  "connections.wslDialog.runBothBackends": {
    en: "Run both backends",
    "zh-CN": "同时运行两个后端",
  },
  "connections.wslDialog.disableWsl": { en: "Disable WSL", "zh-CN": "禁用 WSL" },
  "connections.wslDialog.switchDistro": { en: "Switch distro", "zh-CN": "切换发行版" },
  "connections.tailscaleDialog.disableTitle": {
    en: "Disable Tailscale HTTPS?",
    "zh-CN": "禁用 Tailscale HTTPS？",
  },
  "connections.tailscaleDialog.disableDescription": {
    en: "AgentRouter will restart the local backend without Tailscale Serve.",
    "zh-CN": "AgentRouter 将重启本地后端并关闭 Tailscale Serve。",
  },
  "connections.tailscaleDialog.setupTitle": {
    en: "Set up Tailscale HTTPS?",
    "zh-CN": "配置 Tailscale HTTPS？",
  },
  "connections.tailscaleDialog.setupDescription": {
    en: "AgentRouter will restart the local backend with Tailscale Serve enabled and ask Tailscale to proxy HTTPS traffic to this backend.",
    "zh-CN":
      "AgentRouter 将启用 Tailscale Serve 并重启本地后端，同时请求 Tailscale 将 HTTPS 流量代理到此后端。",
  },
  "connections.tailscaleDialog.httpsPort": { en: "HTTPS port", "zh-CN": "HTTPS 端口" },
  "connections.tailscaleDialog.portRangeError": {
    en: "Enter a port from 1 to 65535.",
    "zh-CN": "请输入 1 到 65535 之间的端口号。",
  },
  "connections.tailscaleDialog.httpsEndpoint": {
    en: "HTTPS endpoint",
    "zh-CN": "HTTPS 端点",
  },
  "connections.tailscaleDialog.pendingEndpoint": {
    en: "Pending MagicDNS endpoint",
    "zh-CN": "等待生成 MagicDNS 端点",
  },
  "connections.tailscaleDialog.enable": { en: "Enable", "zh-CN": "启用" },
  "connections.noEnvTitle": { en: "No environment selected", "zh-CN": "未选择环境" },
  "connections.noEnvDescription": {
    en: "Connect an environment to view its settings and access.",
    "zh-CN": "连接一个环境以查看其设置和访问权限。",
  },
  "connections.thisAppTitle": { en: "This app", "zh-CN": "本应用" },
  "connections.environmentsTitle": { en: "Environments", "zh-CN": "环境" },

  "eas.credentialSource.settings": {
    en: "the access token saved here",
    "zh-CN": "此处保存的访问令牌",
  },
  "eas.credentialSource.env": {
    en: "EXPO_TOKEN on the server",
    "zh-CN": "服务器上的 EXPO_TOKEN",
  },
  "eas.credentialSource.easLogin": {
    en: "the server's eas login",
    "zh-CN": "服务器的 eas login",
  },
  "eas.problem.invalidSecretRef": {
    en: "Enter a valid secret reference.",
    "zh-CN": "请输入有效的密钥引用。",
  },
  "eas.problem.idleMinutesTooLarge": {
    en: "Idle minutes must be smaller than session minutes.",
    "zh-CN": "空闲时长必须小于会话时长。",
  },
  "eas.problem.invalidLabelOrLimits": {
    en: "Give the host a label and limits within the ranges shown.",
    "zh-CN": "请为主机填写名称，并确保各项限制在所示范围内。",
  },
  "eas.dialog.addTitle": { en: "Add EAS host", "zh-CN": "添加 EAS 主机" },
  "eas.dialog.editTitle": { en: "Edit EAS host", "zh-CN": "编辑 EAS 主机" },
  "eas.dialog.description": {
    en: "The environment's server signs in to Expo and starts the sessions. Without a token here it uses EXPO_TOKEN, then its eas login.",
    "zh-CN":
      "该环境的服务器会登录 Expo 并启动会话。若此处未填写令牌，将依次尝试使用 EXPO_TOKEN 及其 eas login。",
  },
  "eas.field.name": { en: "Name", "zh-CN": "名称" },
  "eas.field.accessToken": { en: "Expo access token", "zh-CN": "Expo 访问令牌" },
  "eas.field.optionalPlaceholder": { en: "Optional", "zh-CN": "可选" },
  "eas.field.clearAccessTokenAriaLabel": {
    en: "Clear access token",
    "zh-CN": "清除访问令牌",
  },
  "eas.account.signedIn": {
    en: "Signed in as {user} with {source}.",
    "zh-CN": "已通过{source}登录为 {user}。",
  },
  "eas.account.checking": {
    en: "Checking the Expo account…",
    "zh-CN": "正在检查 Expo 账号…",
  },
  "eas.account.prompt": {
    en: "Check the Expo account before choosing a project.",
    "zh-CN": "选择项目前请先检查 Expo 账号。",
  },
  "eas.account.checkButton": { en: "Check account", "zh-CN": "检查账号" },
  "eas.field.project": { en: "EAS project", "zh-CN": "EAS 项目" },
  "eas.field.fromThreadProject": {
    en: "From the thread's project",
    "zh-CN": "跟随会话所属项目",
  },
  "eas.field.projectDescription": {
    en: "Sessions bill the project's Expo account. \"From the thread's project\" reads extra.eas.projectId from the project's app config.",
    "zh-CN":
      "会话费用将计入该项目的 Expo 账号。“跟随会话所属项目”会从项目的应用配置中读取 extra.eas.projectId。",
  },
  "eas.field.maxConcurrentSessions": { en: "Sessions at once", "zh-CN": "最大并发会话数" },
  "eas.field.maxSessionMinutes": { en: "Session minutes", "zh-CN": "会话时长（分钟）" },
  "eas.field.idleMinutes": { en: "Idle minutes", "zh-CN": "空闲时长（分钟）" },
  "eas.limitsDescription": {
    en: "Expo allows sessions of up to 40 minutes on free accounts and 115 on paid ones, and ends one after the idle minutes without activity, so idle minutes must be smaller than session minutes.",
    "zh-CN":
      "Expo 免费账号单次会话最长 40 分钟，付费账号最长 115 分钟；无活动超过空闲时长后会结束会话，因此空闲时长必须小于会话时长。",
  },
  "eas.limitsDescriptionEdit": {
    en: "Expo allows sessions of up to 40 minutes on free accounts and 115 on paid ones, and ends one after the idle minutes without activity, so idle minutes must be smaller than session minutes. Saving restarts this host, which stops its running sessions.",
    "zh-CN":
      "Expo 免费账号单次会话最长 40 分钟，付费账号最长 115 分钟；无活动超过空闲时长后会结束会话，因此空闲时长必须小于会话时长。保存后会重启此主机，并停止正在运行的会话。",
  },
  "eas.action.cancel": { en: "Cancel", "zh-CN": "取消" },
  "eas.action.saveHost": { en: "Save host", "zh-CN": "保存主机" },

  "fontPicker.notMonospaceTitle": {
    en: '"{value}" isn\'t monospace',
    "zh-CN": "“{value}”不是等宽字体",
  },
  "fontPicker.notMonospaceDescription": {
    en: "Code and terminal need a fixed-width font, so the current font was kept.",
    "zh-CN": "代码和终端需要使用等宽字体，因此已保留当前字体。",
  },
  "fontPicker.defaultTag": { en: "default", "zh-CN": "默认" },
  "fontPicker.searchPlaceholder": { en: "Search fonts…", "zh-CN": "搜索字体…" },
  "fontPicker.empty": { en: "No fonts found.", "zh-CN": "未找到匹配的字体。" },

  "localEnv.errorFallback": {
    en: "Couldn't change this setting.",
    "zh-CN": "无法更改此设置。",
  },
  "localEnv.enabledDescription": {
    en: "Run agents on this computer. Turn off to use AgentRouter only with remote environments.",
    "zh-CN": "在这台电脑上运行智能体。关闭后将仅通过远程环境使用 AgentRouter。",
  },
  "localEnv.disabledDescription": {
    en: "Turned off. Agents only run in remote environments.",
    "zh-CN": "已关闭。智能体仅在远程环境中运行。",
  },
  "localEnv.switchAriaLabel": { en: "Local environment", "zh-CN": "本地环境" },
  "localEnv.turnOffTitle": {
    en: "Turn off local environment?",
    "zh-CN": "关闭本地环境？",
  },
  "localEnv.turnOnTitle": {
    en: "Turn on local environment?",
    "zh-CN": "开启本地环境？",
  },
  "localEnv.turnOffDescription": {
    en: "AgentRouter will restart without running a server on this computer. Any agents and terminals running here will stop, and other devices will no longer be able to connect to this computer. Your projects, history, and remote environments are unaffected.",
    "zh-CN":
      "AgentRouter 将重启且不再在这台电脑上运行服务器。本机正在运行的智能体和终端将会停止，其他设备也将无法连接到此电脑。你的项目、历史记录和远程环境不受影响。",
  },
  "localEnv.turnOnDescription": {
    en: "AgentRouter will restart and start running a server on this computer again.",
    "zh-CN": "AgentRouter 将重启并重新在这台电脑上运行服务器。",
  },
  "localEnv.cancel": { en: "Cancel", "zh-CN": "取消" },
  "localEnv.restarting": { en: "Restarting…", "zh-CN": "正在重启…" },
  "localEnv.restartAndTurnOff": { en: "Restart and turn off", "zh-CN": "重启并关闭" },
  "localEnv.restartAndTurnOn": { en: "Restart and turn on", "zh-CN": "重启并开启" },

  "licenses.error.requestFailed": {
    en: "The license manifest request failed with status {status}.",
    "zh-CN": "许可证清单请求失败，状态码：{status}。",
  },
  "licenses.error.couldNotLoad": {
    en: "The license manifest could not load.",
    "zh-CN": "无法加载许可证清单。",
  },
  "licenses.error.timeout": {
    en: "The license manifest took too long to load.",
    "zh-CN": "许可证清单加载超时。",
  },
  "licenses.viewSourceAriaLabel": {
    en: "View project source for {name}",
    "zh-CN": "查看 {name} 的项目源码",
  },
  "licenses.projectSourceTitle": { en: "Project source", "zh-CN": "项目源码" },
  "licenses.countAll": { en: "{total} notices", "zh-CN": "{total} 份声明" },
  "licenses.countFiltered": { en: "{filtered} of {total}", "zh-CN": "{filtered} / {total}" },
  "licenses.searchAriaLabel": {
    en: "Search open-source licenses",
    "zh-CN": "搜索开源许可证",
  },
  "licenses.searchLabel": { en: "Search licenses", "zh-CN": "搜索许可证" },
  "licenses.errorTitle": {
    en: "Open-source notices are unavailable",
    "zh-CN": "无法显示开源许可声明",
  },
  "licenses.tryAgain": { en: "Try again", "zh-CN": "重试" },
  "licenses.sectionTitle": { en: "Third-party notices", "zh-CN": "第三方许可声明" },
  "licenses.noMatches": {
    en: "No licenses match that search.",
    "zh-CN": "没有匹配该搜索条件的许可证。",
  },
  "licenses.loading": {
    en: "Loading open-source notices…",
    "zh-CN": "正在加载开源许可声明…",
  },

  "processSignal.sendSigint": { en: "Send SIGINT", "zh-CN": "发送 SIGINT" },
  "processSignal.sendSigkill": { en: "Send SIGKILL", "zh-CN": "发送 SIGKILL" },

  "projectActions.importErrorFallback": {
    en: "Failed to import action.",
    "zh-CN": "导入操作失败。",
  },
  "projectActions.title": { en: "Actions", "zh-CN": "操作" },
  "projectActions.description": {
    en: "Commands that run in this project's checkout or its worktree, with optional shortcuts.",
    "zh-CN": "在此项目的检出目录或 Worktree 中运行的命令，可配置可选快捷键。",
  },
  "projectActions.importScripts": { en: "Import scripts", "zh-CN": "导入脚本" },
  "projectActions.importFromAgentRouterJson": {
    en: "Import from agentrouter.json",
    "zh-CN": "从 agentrouter.json 导入",
  },
  "projectActions.importFromAgentRouterJsonDescription": {
    en: "Add actions declared by this checkout without editing them first.",
    "zh-CN": "直接添加此检出目录中声明的操作，无需预先编辑。",
  },
  "projectActions.addAction": { en: "Add action", "zh-CN": "添加操作" },
  "projectActions.mixedTitle": {
    en: "Different actions across environments",
    "zh-CN": "各环境的操作配置不一致",
  },
  "projectActions.mixedDescription": {
    en: "Choose one environment to edit its list. Adding an action here adds it on every selected environment.",
    "zh-CN": "请选择单个环境以编辑其列表。在此添加操作会同步添加到所有已选环境。",
  },
  "projectActions.invalidJsonTitle": {
    en: "agentrouter.json is invalid",
    "zh-CN": "agentrouter.json 无效",
  },
  "projectActions.invalidJsonDescription": {
    en: "A agentrouter.json exists in this checkout but fails to parse, so every action and icon it declares is ignored. Check the JSON syntax and icon values.",
    "zh-CN":
      "此检出目录中存在 agentrouter.json 但解析失败，其中声明的所有操作和图标均已忽略。请检查 JSON 语法和图标值。",
  },

  "projectDefaults.toast.defaultModelNotSaved": {
    en: "Default model not saved",
    "zh-CN": "未能保存默认模型",
  },
  "projectDefaults.model.title": { en: "Model", "zh-CN": "模型" },
  "projectDefaults.model.projectDesc": {
    en: "Model for new threads in this project.",
    "zh-CN": "此项目中新会话使用的模型。",
  },
  "projectDefaults.model.autoDesc": {
    en: "Default model for new threads, selected automatically. Projects can override it.",
    "zh-CN": "新会话的默认模型（自动选择）。各项目可单独覆盖。",
  },
  "projectDefaults.model.defaultDesc": {
    en: "Default model for new threads. Projects can override it.",
    "zh-CN": "新会话的默认模型。各项目可单独覆盖。",
  },
  "projectDefaults.model.mixedAutoStatus": {
    en: "Automatic defaults differ. Select one environment or choose a shared model to edit effort.",
    "zh-CN": "自动默认模型不一致。请选择单个环境或选定共享模型以编辑推理强度。",
  },
  "projectDefaults.model.mixedStatus": {
    en: "Defaults differ. Select one environment or choose a shared model to edit effort.",
    "zh-CN": "默认模型不一致。请选择单个环境或选定共享模型以编辑推理强度。",
  },
  "projectDefaults.model.resetLabel": { en: "default model", "zh-CN": "默认模型" },
  "projectDefaults.model.automaticMixed": { en: "Automatic (mixed)", "zh-CN": "自动（混合）" },
  "projectDefaults.mixed": { en: "Mixed", "zh-CN": "混合" },
  "projectDefaults.noProviders": { en: "No providers available", "zh-CN": "暂无可用 Provider" },
  "projectDefaults.workspace.title": { en: "Workspace", "zh-CN": "工作区" },
  "projectDefaults.workspace.projectDesc": {
    en: "Where new threads in this project start.",
    "zh-CN": "此项目中新会话的启动位置。",
  },
  "projectDefaults.workspace.defaultDesc": {
    en: "Where new threads start. Projects and their agentrouter.json can override it.",
    "zh-CN": "新会话的启动位置。各项目及其 agentrouter.json 可单独覆盖。",
  },
  "projectDefaults.workspace.resetLabel": { en: "default workspace", "zh-CN": "默认工作区" },
  "projectDefaults.workspace.ariaLabel": { en: "Default workspace", "zh-CN": "默认工作区" },
  "projectDefaults.unavailable": { en: "Unavailable", "zh-CN": "不可用" },
  "projectDefaults.fallback.description": {
    en: "Used for new threads when the default model's provider is out of usage.",
    "zh-CN": "当默认模型的 Provider 配额耗尽时，新会话将使用此模型。",
  },
  "projectDefaults.fallback.resetLabel": { en: "fallback model", "zh-CN": "备用模型" },
  "projectDefaults.fallback.ariaLabel": { en: "Fallback model", "zh-CN": "备用模型" },
  "projectDefaults.fallback.none": { en: "None", "zh-CN": "无" },
  "projectDefaults.toast.fallbackModelNotSaved": {
    en: "Fallback model not saved",
    "zh-CN": "未能保存备用模型",
  },
  "projectDefaults.section.repositories": { en: "Repositories", "zh-CN": "代码仓库" },
  "projectDefaults.section.newThreads": { en: "New threads", "zh-CN": "新会话" },
  "projectDefaults.permissions.projectDesc": {
    en: "Permissions for new threads in this project.",
    "zh-CN": "此项目中新会话的权限设置。",
  },
  "projectDefaults.permissions.defaultDesc": {
    en: "Default permissions for new threads. Projects can override them.",
    "zh-CN": "新会话的默认权限。各项目可单独覆盖。",
  },
  "projectDefaults.permissions.resetLabel": { en: "default permissions", "zh-CN": "默认权限" },
  "projectDefaults.permissions.ariaLabel": { en: "Default permissions", "zh-CN": "默认权限" },
  "projectDefaults.autoPull.title": { en: "Automatically pull", "zh-CN": "自动拉取" },
  "projectDefaults.autoPull.projectDesc": {
    en: "Keeps this project's default branch current when the checkout has no local changes or commits.",
    "zh-CN": "当检出目录没有本地更改或提交时，保持此项目的默认分支为最新。",
  },
  "projectDefaults.autoPull.defaultDesc": {
    en: "Keeps the default branch current when the checkout has no local changes or commits. Projects can override it.",
    "zh-CN": "当检出目录没有本地更改或提交时，保持默认分支为最新。各项目可单独覆盖。",
  },
  "projectDefaults.autoPull.resetLabel": {
    en: "default automatic pull",
    "zh-CN": "默认自动拉取",
  },
  "projectDefaults.autoPull.resetTooltip": {
    en: "Reset automatic pull to off",
    "zh-CN": "将自动拉取重置为关闭",
  },
  "projectDefaults.autoPull.ariaLabel": {
    en: "Default automatic pull",
    "zh-CN": "默认自动拉取",
  },
  "projectDefaults.agentCredits.description": {
    en: "Remove recognized agent credit lines from merge and squash messages on hosts that support it, keeping human co-authors. Includes auto-merge. Excludes merge queues, stack merges, and existing commits.",
    "zh-CN":
      "在支持的托管平台上，从合并和压缩提交消息中移除已识别的智能体署名行，同时保留人类共同作者。包含自动合并，不包含合并队列、栈合并及已有提交。",
  },
  "projectDefaults.agentCredits.resetLabel": {
    en: "agent credit removal",
    "zh-CN": "移除智能体署名",
  },
  "projectDefaults.agentCredits.resetTooltip": {
    en: "Keep agent credits",
    "zh-CN": "保留智能体署名",
  },
  "projectDefaults.agentCredits.ariaLabel": {
    en: "Remove agent credits when merging",
    "zh-CN": "合并时移除智能体署名",
  },
  "projectDefaults.mergeMethod.projectDesc": {
    en: "Pull requests in this project start with this method.",
    "zh-CN": "此项目中的 PR 默认使用此合并方式。",
  },
  "projectDefaults.mergeMethod.defaultDesc": {
    en: "Pull requests start with this method. Last selected reuses whatever you chose most recently on this device.",
    "zh-CN": "PR 默认使用此合并方式。“上次选择”将沿用你在此设备上最近一次选择的方式。",
  },
  "projectDefaults.mergeMethod.resetLabel": {
    en: "default merge method",
    "zh-CN": "默认合并方式",
  },
  "projectDefaults.mergeMethod.resetTooltip": {
    en: "Reset to last selected",
    "zh-CN": "重置为上次选择",
  },
  "projectDefaults.mergeMethod.ariaLabel": {
    en: "Default pull request merge method",
    "zh-CN": "默认 PR 合并方式",
  },
  "projectDefaults.mergeMethod.lastSelected": { en: "Last selected", "zh-CN": "上次选择" },
  "projectDefaults.submodules.projectDesc": {
    en: "How new worktrees in this project populate git submodules.",
    "zh-CN": "此项目中新建 Worktree 时初始化 Git 子模块的方式。",
  },
  "projectDefaults.submodules.defaultDesc": {
    en: "How new worktrees populate git submodules. Projects and their agentrouter.json can override it.",
    "zh-CN": "新建 Worktree 时初始化 Git 子模块的方式。各项目及其 agentrouter.json 可单独覆盖。",
  },
  "projectDefaults.submodules.resetLabel": {
    en: "worktree submodules",
    "zh-CN": "Worktree 子模块",
  },
  "projectDefaults.submodules.ariaLabel": {
    en: "Worktree submodules",
    "zh-CN": "Worktree 子模块",
  },

  "providerForm.localAcp.executableLabel": { en: "Executable", "zh-CN": "可执行文件" },
  "providerForm.localAcp.executableDescription": {
    en: "Executable name or path on this environment.",
    "zh-CN": "此环境上的可执行文件名称或路径。",
  },
  "providerForm.localAcp.executablePlaceholder": { en: "e.g. dsh", "zh-CN": "例如 dsh" },
  "providerForm.arguments.title": { en: "Arguments", "zh-CN": "启动参数" },
  "providerForm.arguments.description": {
    en: "One literal argument per row, in launch order.",
    "zh-CN": "每行一个字面量参数，按启动顺序传递。",
  },
  "providerForm.arguments.add": { en: "Add argument", "zh-CN": "添加参数" },
  "providerForm.arguments.itemAriaLabel": { en: "Argument {index}", "zh-CN": "参数 {index}" },
  "providerForm.arguments.removeAriaLabel": {
    en: "Remove argument {index}",
    "zh-CN": "移除参数 {index}",
  },
  "providerForm.clearFieldAriaLabel": { en: "Clear {label}", "zh-CN": "清除 {label}" },

  "storage.worktreesDir.description": {
    en: "Folder where new worktrees are created, on any drive, such as D:\\worktrees or ~/worktrees. Existing worktrees stay where they are. Leave empty to use the AgentRouter data folder.",
    "zh-CN":
      "新建 Worktree 的存放文件夹（可位于任意磁盘，例如 D:\\worktrees 或 ~/worktrees）。现有 Worktree 位置不变。留空则使用 AgentRouter 数据目录。",
  },
  "storage.worktreesDir.resetLabel": { en: "worktree location", "zh-CN": "Worktree 位置" },
  "storage.worktreesDir.ariaLabel": { en: "Worktree location", "zh-CN": "Worktree 位置" },
  "storage.mixed": { en: "Mixed", "zh-CN": "混合" },
  "storage.worktreesDir.defaultPlaceholder": { en: "Default", "zh-CN": "默认" },
  "storage.retention.decreaseAriaLabel": { en: "Decrease {label}", "zh-CN": "减少{label}" },
  "storage.retention.inputAriaLabel": { en: "{label} in days", "zh-CN": "{label}（天）" },
  "storage.retention.days": { en: "days", "zh-CN": "天" },
  "storage.retention.increaseAriaLabel": { en: "Increase {label}", "zh-CN": "增加{label}" },
  "storage.off": { en: "Off", "zh-CN": "关闭" },
  "storage.keepWhen.anyLocalFiles": { en: "Any local files", "zh-CN": "任意本地文件" },
  "storage.keepWhen.uncommittedChanges": { en: "Uncommitted changes", "zh-CN": "未提交的更改" },
  "storage.keepWhen.trackedChanges": {
    en: "Edited tracked files",
    "zh-CN": "已修改的跟踪文件",
  },
  "storage.lastRun.everyMachine": {
    en: "{counts} on every machine",
    "zh-CN": "所有设备均为：{counts}",
  },
  "storage.lastRun.entry": { en: "{label}: {counts}", "zh-CN": "{label}：{counts}" },
  "storage.cleanup.kindWorktrees": { en: "Worktrees", "zh-CN": "Worktree" },
  "storage.cleanup.kindRotatedLogs": { en: "Rotated logs", "zh-CN": "轮转日志" },
  "storage.cleanup.kindBrowserArtifacts": { en: "Browser artifacts", "zh-CN": "浏览器产物" },
  "storage.cleanup.fieldMachine": { en: "Machine", "zh-CN": "设备" },
  "storage.cleanup.fieldProject": { en: "Project", "zh-CN": "项目" },
  "storage.cleanup.fieldFolder": { en: "Folder", "zh-CN": "文件夹" },
  "storage.cleanup.fieldThread": { en: "Thread", "zh-CN": "会话" },
  "storage.cleanup.fileSingular": { en: "{count} file", "zh-CN": "{count} 个文件" },
  "storage.cleanup.filePlural": { en: "{count} files", "zh-CN": "{count} 个文件" },
  "storage.cleanup.moreResults": {
    en: "{label}: {count} more results.",
    "zh-CN": "{label}：另有 {count} 条结果。",
  },
  "storage.cleanup.nothingNeeded": {
    en: "{label}: Nothing needed cleanup.",
    "zh-CN": "{label}：无需清理。",
  },
  "storage.cleanup.counts": {
    en: "{removed} removed, {kept} kept",
    "zh-CN": "已移除 {removed} 项，保留 {kept} 项",
  },
  "storage.cleanup.countsWithFailed": {
    en: "{removed} removed, {kept} kept, {failed} failed",
    "zh-CN": "已移除 {removed} 项，保留 {kept} 项，失败 {failed} 项",
  },
  "storage.cleanup.lastRunSummary": {
    en: "Last run {time}. {bytes} recovered.",
    "zh-CN": "上次运行于 {time}，已释放 {bytes}。",
  },
  "storage.cleanup.lastRunSummaryFailedOne": {
    en: "Last run {time}. {bytes} recovered. {failed} item couldn't be removed.",
    "zh-CN": "上次运行于 {time}，已释放 {bytes}，有 {failed} 项无法移除。",
  },
  "storage.cleanup.lastRunSummaryFailedMany": {
    en: "Last run {time}. {bytes} recovered. {failed} items couldn't be removed.",
    "zh-CN": "上次运行于 {time}，已释放 {bytes}，有 {failed} 项无法移除。",
  },
  "storage.cleanup.loadLastRunError": {
    en: "Could not load the last run.",
    "zh-CN": "无法加载上次运行记录。",
  },
  "storage.cleanup.loadingLastRun": {
    en: "Loading last run…",
    "zh-CN": "正在加载上次运行记录…",
  },
  "storage.cleanup.neverRun": {
    en: "Cleanup hasn't run yet.",
    "zh-CN": "尚未运行过清理。",
  },
  "storage.cleanup.toastFailedTitle": {
    en: "Cleanup failed on {label}",
    "zh-CN": "{label} 清理失败",
  },
  "storage.cleanup.toastCouldNotRunTitle": {
    en: "Could not run cleanup on {label}",
    "zh-CN": "无法在 {label} 上运行清理",
  },
  "storage.cleanup.sectionTitle": { en: "Cleanup", "zh-CN": "清理" },
  "storage.cleanup.turnOnRuleHint": {
    en: "Turn on a cleanup rule to use this.",
    "zh-CN": "请先启用至少一条清理规则。",
  },
  "storage.cleanup.machineSummary": {
    en: "{label}: {description}",
    "zh-CN": "{label}：{description}",
  },
  "storage.cleanup.deleting": { en: "Deleting…", "zh-CN": "正在清理…" },
  "storage.cleanup.deleteNow": { en: "Delete now", "zh-CN": "立即清理" },
  "storage.cleanup.lastRunTitle": { en: "Last run", "zh-CN": "上次运行" },
  "storage.scopeNotice.updateEnvironments": {
    en: "Update the selected environments to use storage cleanup, or choose a machine that supports it.",
    "zh-CN": "请更新所选环境以使用存储清理功能，或选择支持该功能的设备。",
  },
  "storage.mixedAcrossMachines": {
    en: "Mixed across selected machines",
    "zh-CN": "所选设备配置不一致",
  },
  "storage.scopeNotice.updateMachinesForProject": {
    en: "Update the selected machines to configure project worktree cleanup.",
    "zh-CN": "请更新所选设备以配置项目级 Worktree 清理。",
  },
  "storage.worktree.autoTitle": {
    en: "Automatic worktree cleanup",
    "zh-CN": "自动清理 Worktree",
  },
  "storage.worktree.autoDescOff": {
    en: "Keep this project's worktrees until you delete them manually.",
    "zh-CN": "保留此项目的 Worktree，直至你手动删除。",
  },
  "storage.worktree.autoDescCustom": {
    en: "Use these rules for this project.",
    "zh-CN": "对此项目使用以下规则。",
  },
  "storage.worktree.autoDescInherit": {
    en: "Use each machine's worktree cleanup settings.",
    "zh-CN": "沿用各设备的 Worktree 清理设置。",
  },
  "storage.worktree.modeInherit": { en: "Inherit", "zh-CN": "继承" },
  "storage.worktree.modeCustom": { en: "Custom", "zh-CN": "自定义" },
  "storage.worktree.deleteOnDeleteTitle": {
    en: "Delete worktrees with deleted threads",
    "zh-CN": "删除会话时删除 Worktree",
  },
  "storage.worktree.deleteOnDeleteDesc": {
    en: "Remove unused worktrees when active or archived threads are deleted. Worktrees with local changes are kept.",
    "zh-CN": "删除活跃或已归档会话时，移除未使用的 Worktree。包含本地更改的 Worktree 将被保留。",
  },
  "storage.worktree.deleteMergedTitle": {
    en: "Delete merged worktrees",
    "zh-CN": "删除已合并的 Worktree",
  },
  "storage.worktree.deleteMergedDesc": {
    en: "Remove worktrees whose pull request is merged and whose commits are included in the default branch.",
    "zh-CN": "移除 PR 已合并且提交已合入默认分支的 Worktree。",
  },
  "storage.worktree.deleteInactiveTitle": {
    en: "Delete inactive worktrees",
    "zh-CN": "删除不活跃的 Worktree",
  },
  "storage.worktree.deleteInactiveDesc": {
    en: "Remove worktrees after their threads have been inactive for this many days. Branches and thread history are kept.",
    "zh-CN": "在会话超过指定天数无活动后移除其 Worktree。分支和会话历史将被保留。",
  },
  "storage.worktree.deleteSettledTitle": {
    en: "Delete settled worktrees",
    "zh-CN": "删除已完成的 Worktree",
  },
  "storage.worktree.offlineMachinesStatus": {
    en: "Offline machines will not get this setting",
    "zh-CN": "离线设备不会应用此设置",
  },
  "storage.sentenceSeparator": { en: ". ", "zh-CN": "。" },
  "storage.worktree.deleteSettledDesc": {
    en: "Remove worktrees this many days after their thread settles. Set 0 days to remove them at the next cleanup. Branches and thread history are kept.",
    "zh-CN":
      "在会话完成后经过指定天数移除其 Worktree。设为 0 天将在下次清理时立即移除。分支和会话历史将被保留。",
  },
  "storage.worktree.deleteUnchangedTitle": {
    en: "Delete unchanged worktrees",
    "zh-CN": "删除未改动的 Worktree",
  },
  "storage.worktree.deleteUnchangedDesc": {
    en: "Remove worktrees with no commits beyond the default branch.",
    "zh-CN": "移除相对于默认分支没有新提交的 Worktree。",
  },
  "storage.worktree.keepWhenDescAnyLocal": {
    en: "Includes ignored files, except node_modules.",
    "zh-CN": "包含被忽略的文件（node_modules 除外）。",
  },
  "storage.worktree.keepWhenDescTracked": {
    en: "Deletes untracked and ignored files, including .env.",
    "zh-CN": "会删除未跟踪和被忽略的文件（包括 .env）。",
  },
  "storage.worktree.keepWhenDescUncommitted": {
    en: "Keeps edits and untracked files. Deletes ignored files, including .env.",
    "zh-CN": "保留已修改和未跟踪的文件，删除被忽略的文件（包括 .env）。",
  },
  "storage.worktree.keepWhenAriaLabel": {
    en: "Keep worktrees with local changes",
    "zh-CN": "保留含本地更改的 Worktree",
  },
  "storage.artifacts.sectionTitle": { en: "Artifacts and logs", "zh-CN": "产物与日志" },
  "storage.artifacts.deleteBrowserTitle": {
    en: "Delete old browser artifacts",
    "zh-CN": "删除旧的浏览器产物",
  },
  "storage.artifacts.deleteBrowserDesc": {
    en: "Delete saved browser captures after this many days. Older capture links will no longer open.",
    "zh-CN": "在超过指定天数后删除已保存的浏览器捕获内容。较早的捕获链接将无法再打开。",
  },
  "storage.artifacts.deleteLogsTitle": {
    en: "Delete old rotated logs",
    "zh-CN": "删除旧的轮转日志",
  },
  "storage.artifacts.deleteLogsDesc": {
    en: "Delete inactive rotated log files after this many days. Current logs are kept.",
    "zh-CN": "在超过指定天数后删除不活跃的轮转日志文件。当前日志将被保留。",
  },
} as const satisfies MessageCatalog;
