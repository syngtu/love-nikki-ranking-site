import { useState, type FormEvent } from "react";
import { downloadTextFile, requestClothesDate } from "../toolsApi";

type RequestStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; message: string }
  | { kind: "error"; message: string };

function GetClothesDateForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [status, setStatus] = useState<RequestStatus>({ kind: "idle" });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus({ kind: "loading" });
    const result = await requestClothesDate(email, password);
    setPassword("");

    if (!result.ok) {
      setStatus({ kind: "error", message: result.message });
      return;
    }

    downloadTextFile(result.file.filename, result.file.content);
    setStatus({
      kind: "success",
      message: `Downloaded ${result.file.filename} (${result.file.count} items).`,
    });
  };

  const isLoading = status.kind === "loading";

  return (
    <form className="tool-form" onSubmit={handleSubmit}>
      <label className="tool-field">
        Email
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="off"
          required
          disabled={isLoading}
        />
      </label>
      <label className="tool-field">
        Password
        <span className="tool-password-wrap">
          <input
            type={isPasswordVisible ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="off"
            required
            disabled={isLoading}
          />
          <button
            type="button"
            className="tool-password-toggle"
            onClick={() => setIsPasswordVisible((visible) => !visible)}
            aria-pressed={isPasswordVisible}
            aria-label={isPasswordVisible ? "Hide password" : "Show password"}
          >
            {isPasswordVisible ? "Hide" : "Show"}
          </button>
        </span>
      </label>
      <button type="submit" className="tool-submit" disabled={isLoading}>
        {isLoading ? "Getting your file…" : "Get clothes_date"}
      </button>
      {(status.kind === "success" || status.kind === "error") && (
        <p className={`tool-status tool-status--${status.kind}`} role="status">
          {status.message}
        </p>
      )}
    </form>
  );
}

export function ToolsView() {
  return (
    <article className="about">
      <div className="about-sections">
        <section className="about-section">
          <h3 className="about-section-title">Get clothes_date</h3>
          <div className="about-section-body">
            <p>
              This tool gets your <code>clothes_date</code> file without you
              having to use an emulator or root the game yourself. First, make sure you've enabled email/password login on your account, then enter
              the email and password below. The
              file will then download.
            </p>
            <p>
              <code>clothes_date</code> is a file that you can upload to
              various guide sites to import your wardrobe automatically. It
              includes every item you've ever had, including items you've
              since recoloured and no longer own.
            </p>
            <ul>
              <li>
                You can make up to <strong>5 requests every 20 minutes</strong>.
                Failed logins count towards this limit.
              </li>
              <li>
                To enforce the request limit, your IP
                address is kept for 20 minutes, then deleted.
              </li>
              <li>
                <strong>Your email and password are never logged or stored.</strong>{" "}
                They are only used to log in to the game for this one request.
              </li>
              <li>
                This tool is fan-made and not affiliated with the game. It is
                provided as-is, and you use it at your own risk.
              </li>
            </ul>
            <GetClothesDateForm />
          </div>
        </section>
      </div>
    </article>
  );
}
