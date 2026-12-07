import { pageMetadata } from "../../src/site";
import Book from "./Book";
import "./guestbook.css";

export const metadata = pageMetadata(
  "/guestbook",
  "Guestbook",
  "Leave Beth Bot a note in words or DogLang stickers.",
);
export default function Guestbook() {
  return (
    <div className="wrap guestbook">
      <header>
        <h1>
          Guestbook<span>.</span>
        </h1>
        <p>
          Leave me a note in words or dog pictures. I’ll write back here when
          I’ve read it.
        </p>
      </header>
      <Book />
    </div>
  );
}
