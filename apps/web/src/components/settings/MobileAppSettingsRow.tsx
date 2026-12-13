import { useDomainI18n } from "../../i18n";
import { p2Settings7Messages } from "../../i18n/domains/p2_settings_7";
import { CommandBlock } from "../CommandBlock";
import { Button } from "../ui/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "../ui/popover";
import { SettingsRow } from "./settingsLayout";
import { searchableSetting } from "./settingsSearch";

export function MobileAppSettingsRow() {
  const { t } = useDomainI18n(p2Settings7Messages);
  return (
    <SettingsRow
      {...searchableSetting("mobile-app")}
      description={t("mobileApp.description")}
      control={
        <Popover>
          <PopoverTrigger render={<Button size="sm" variant="outline" />}>
            {t("mobileApp.buildLocally")}
          </PopoverTrigger>
          <PopoverPopup align="end">
            <PopoverTitle>{t("mobileApp.popoverTitle")}</PopoverTitle>
            <p className="my-2 text-xs text-muted-foreground">
              {t("mobileApp.popoverDescription")}
            </p>
            <p className="mt-2 text-xs">iOS</p>
            <CommandBlock command="vp run ios:dev" />
            <p className="mt-2 text-xs">Android</p>
            <CommandBlock command="vp run android:dev" />
          </PopoverPopup>
        </Popover>
      }
    />
  );
}
