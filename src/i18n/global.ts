import sk from "../../messages/sk.json";

declare module "next-intl" {
  interface AppConfig {
    Messages: typeof sk;
  }
}
