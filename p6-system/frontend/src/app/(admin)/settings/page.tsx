import { SettingsTabs } from "@/components/settings/settings-tabs";
import { referenceMock } from "@/mocks/reference";
import { activityMock, rolePermissionsMock } from "@/mocks/settings";

// Settings (Figma 15): reference data from IF01, roles and the activity log. All read-only.
export default function SettingsPage() {
  return (
    <main className="page">
      <section aria-labelledby="settings-heading" className="card panel">
        <header className="panel-head">
          <h1 id="settings-heading">ตั้งค่า</h1>
        </header>
        <SettingsTabs activity={activityMock} reference={referenceMock} roles={rolePermissionsMock} />
      </section>
    </main>
  );
}
