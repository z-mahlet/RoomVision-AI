import express, { type ErrorRequestHandler, type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";

const app: Express = express();
app.set("trust proxy", 1);

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json({ limit: "12mb" }));
app.use(express.urlencoded({ extended: true, limit: "12mb" }));

app.use("/api", router);

const bodyParserErrorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  const errorType =
    error && typeof error === "object" && "type" in error
      ? error.type
      : undefined;
  if (errorType === "entity.too.large") {
    res.status(413).json({
      error: "The room photo is too large. Choose a smaller image or crop it before uploading.",
    });
    return;
  }
  next(error);
};

app.use(bodyParserErrorHandler);

export default app;
