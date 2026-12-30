import { Hono } from "hono";
import redirectToShowHandler from "./redirect-to-show.js";

export default function createRoutes(input) {
  const routes = new Hono();

  routes.post("/", redirectToShowHandler(input));

  return routes;
};