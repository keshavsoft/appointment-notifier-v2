import { Hono } from "hono";
import allHandler from "./all.js";

export default function showRoutes(input) {
  const routes = new Hono();

  routes.get("/", allHandler(input));

  return routes;
};