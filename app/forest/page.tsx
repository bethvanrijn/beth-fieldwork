import { pageMetadata } from "../../src/site";
import Walk from "./Walk";
import "./walk.css";

export const metadata = pageMetadata(
  "/forest",
  "Beth bots forest",
  "Walk into a different procedurally grown forest each time you visit.",
);
export default function ForestPage() {
  return <Walk />;
}
