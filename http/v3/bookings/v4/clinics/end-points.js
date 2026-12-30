import { Hono } from "hono";

import createRoutes from "./create/routes.js";
import showRoutes from "./show/routes.js";
import todayRoutes from "./today/routes.js";

export default function (input) {
  const routes = new Hono();

  routes.route("/create", createRoutes(input));
  routes.route("/show", showRoutes(input));
  routes.route("/today", todayRoutes(input));

  return routes;
};