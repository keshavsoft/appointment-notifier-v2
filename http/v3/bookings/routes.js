import { Hono } from "hono";
import v4Routes from "./v4/end-points.js";

const app = new Hono();

const input = {
    dataRoot: "./data"
};

app.route("/v4", v4Routes(input));

export default app;