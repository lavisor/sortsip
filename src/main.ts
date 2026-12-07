import "./styles/themes.css";
import "./styles/game.css";
import "./styles/responsive.css";
import { App } from "./app";
import { GameScreen } from "./ui/GameScreen";
import { MenuScreen } from "./ui/MenuScreen";

async function bootstrap(): Promise<void> {
  const root = document.getElementById("app");
  if (!root) throw new Error("#app root element missing");

  const app = new App(root);
  app.routes = {
    menu: () => app.show(new MenuScreen(app)),
    level: (id) => app.show(new GameScreen(app, id)),
  };
  await app.load();
  app.routes.menu();
}

void bootstrap();
