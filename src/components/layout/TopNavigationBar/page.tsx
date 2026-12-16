import LeftSideBarToggle from "./components/LeftSideBarToggle";
import LanguageSwitch from "./components/LanguageSwitch";
import ProfileDropdown from "./components/ProfileDropdown";
import SearchBox from "./components/SearchBox";
import ThemeCustomizerToggle from "./components/ThemeCustomizerToggle";
import ThemeModeToggle from "./components/ThemeModeToggle";
import TopBarTitle from "./components/TopBarTitle";

export default function TopNavigationBar() {
  return (
    <header className="topbar">
      <div className="container-fluid">
        <div className="navbar-header">
          <div className="d-flex align-items-center">
            <LeftSideBarToggle />
            <TopBarTitle />
          </div>
          <div className="d-flex align-items-center gap-1">
            <ThemeModeToggle />
            <LanguageSwitch />
            <ThemeCustomizerToggle />
            <ProfileDropdown />
            <SearchBox />
          </div>
        </div>
      </div>
    </header>
  );
}
