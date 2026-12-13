import { afterEach, describe, expect, it } from "vite-plus/test";

import {
  commonMessages,
  getUiLocale,
  resetUiLocale,
  setUiLocale,
  translateMessage,
  translateServerText,
} from "./index";
import { resolveSystemUiLocale } from "./store";

describe("i18n", () => {
  afterEach(() => {
    resetUiLocale();
  });

  it("defaults to English under Vitest and switches locales dynamically", () => {
    expect(getUiLocale()).toBe("en");
    expect(translateMessage(commonMessages, "action.save")).toBe("Save");

    setUiLocale("zh-CN");
    expect(getUiLocale()).toBe("zh-CN");
    expect(translateMessage(commonMessages, "action.save")).toBe("保存");
  });

  it("resolves English by default and zh-CN only when primary system language is Chinese", () => {
    expect(resolveSystemUiLocale([])).toBe("en");
    expect(resolveSystemUiLocale([undefined, null, ""])).toBe("en");
    expect(resolveSystemUiLocale(["en-US", "zh-CN"])).toBe("en");
    expect(resolveSystemUiLocale(["ja-JP"])).toBe("en");
    expect(resolveSystemUiLocale(["zh-CN", "en-US"])).toBe("zh-CN");
    expect(resolveSystemUiLocale(["zh-Hans-CN"])).toBe("zh-CN");
    expect(resolveSystemUiLocale(["zh_TW"])).toBe("zh-CN");
    expect(resolveSystemUiLocale(["zh"])).toBe("zh-CN");
    expect(resolveSystemUiLocale([undefined, "zh-HK"])).toBe("zh-CN");
  });

  it("interpolates template parameters cleanly", () => {
    const catalog = {
      count: { en: "{count} files", "zh-CN": "{count} 个文件" },
    } as const;
    expect(translateMessage(catalog, "count", { count: 4 }, "en")).toBe("4 files");
    expect(translateMessage(catalog, "count", { count: 4 }, "zh-CN")).toBe("4 个文件");
  });

  it("translates known server status and error strings only in zh-CN", () => {
    expect(translateServerText("Running", "en")).toBe("Running");
    expect(translateServerText("Running", "zh-CN")).toBe("运行中");
    expect(translateServerText("Invalid pairing code.", "zh-CN")).toBe("配对码无效");
    expect(translateServerText("Connection failed: ECONNREFUSED", "zh-CN")).toBe(
      "连接失败：ECONNREFUSED",
    );
  });
});
