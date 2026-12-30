import { Hono } from "hono";
import { serveStatic } from "@hono/node-server/serve-static";
import apiBookings from "./bookings/routes.js";

export function createHttpApp() {
  const app = new Hono();

  app.use('/*', serveStatic({
    root: './public'
  }));

  app.route("/bookings", apiBookings);

  return app;
};