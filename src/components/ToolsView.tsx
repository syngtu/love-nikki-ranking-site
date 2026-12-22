import { useState, type ChangeEvent, type FormEvent } from "react";
import { formatScore } from "../data";
import {
  accountIdFromFileName,
  downloadTextFile,
  requestClothesDate,
  requestPotentialRanks,
  type PotentialRanks,
  type PotentialRanksMode,
} from "../toolsApi";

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

const POTENTIAL_RANKS_MODES: { mode: PotentialRanksMode; label: string }[] = [
  { mode: "story", label: "Story" },
  { mode: "commission", label: "Commission" },
];

type PotentialRanksStatus =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; potentialRanks: PotentialRanks; accountId: string }
  | { kind: "error"; message: string };

function formatRank(rank: number | null): string {
  return rank === null ? "—" : `#${rank}`;
}

function formatGain(gain: number | null): string {
  if (gain === null) return "—";
  return gain > 0 ? `+${formatScore(gain)}` : formatScore(gain);
}

function PotentialRanksSummary({ potentialRanks, accountId }: { potentialRanks: PotentialRanks; accountId: string }) {
  return (
    <div className="potential-ranks-result">
      <table className="stage-table potential-ranks-table">
        <thead>
          <tr>
            <th>Mode</th>
            <th>Current points</th>
            <th>Potential points</th>
            <th>Points gained</th>
            <th>Current overall rank</th>
            <th>Potential overall rank</th>
            <th>Places gained</th>
          </tr>
        </thead>
        <tbody>
          {POTENTIAL_RANKS_MODES.map(({ mode, label }) => {
            const summary = potentialRanks.summary[mode];
            return (
              <tr key={mode}>
                <td>{label}</td>
                <td className="score">{formatScore(summary.current_points)}</td>
                <td className="score">{formatScore(summary.potential_points)}</td>
                <td>{formatGain(summary.points_jump)}</td>
                <td>{formatRank(summary.current_rank)}</td>
                <td>{formatRank(summary.potential_rank)}</td>
                <td>{formatGain(summary.rank_jump)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="potential-ranks-downloads">
        {POTENTIAL_RANKS_MODES.map(({ mode, label }) => (
          <button
            key={mode}
            type="button"
            className="tool-submit"
            onClick={() => downloadTextFile(`potential_ranks_${mode}_${accountId}.csv`, potentialRanks.csv[mode])}
          >
            Download {label.toLowerCase()} CSV
          </button>
        ))}
      </div>
    </div>
  );
}

function FindPotentialRanksForm() {
  const [clothesDateFile, setClothesDateFile] = useState<File | null>(null);
  const [accountId, setAccountId] = useState("");
  const [status, setStatus] = useState<PotentialRanksStatus>({ kind: "idle" });

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setClothesDateFile(file);
    setAccountId(file ? accountIdFromFileName(file.name) : "");
    setStatus({ kind: "idle" });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!clothesDateFile) return;
    setStatus({ kind: "loading" });
    const result = await requestPotentialRanks(clothesDateFile, accountId);
    setStatus(
      result.ok
        ? { kind: "success", potentialRanks: result.potentialRanks, accountId }
        : { kind: "error", message: result.message },
    );
  };

  const isLoading = status.kind === "loading";

  return (
    <>
      <form className="tool-form" onSubmit={handleSubmit}>
        <label className="tool-field">
          clothes_date file
          <input type="file" onChange={handleFileChange} required disabled={isLoading} />
        </label>
        <label className="tool-field">
          Account ID
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]+"
            title="Your account ID: the number at the end of the clothes_date file name"
            value={accountId}
            onChange={(event) => setAccountId(event.target.value.trim())}
            required
            disabled={isLoading}
          />
        </label>
        <button type="submit" className="tool-submit" disabled={isLoading}>
          Find potential ranks
        </button>
        {isLoading && (
          <p className="tool-status" role="status">
            Loading...
          </p>
        )}
        {status.kind === "error" && (
          <p className="tool-status tool-status--error" role="status">
            {status.message}
          </p>
        )}
      </form>
      {status.kind === "success" && (
        <PotentialRanksSummary potentialRanks={status.potentialRanks} accountId={status.accountId} />
      )}
    </>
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
        <section className="about-section">
          <h3 className="about-section-title">Find potential ranks</h3>
          <div className="about-section-body">
            <p>
              Find the best stages for you to rank on.
            </p>
            <ul>
              <li>Assumes perfect skill use, max level Charm and Smile, and active Wishing Star and max level 'Cloud Adventure' book for commissions.</li>
              <li>All scores are rounded to the nearest 100 for display purposes.</li>
              <li>Due to the game having a 1% randomiser for each attribute, even with perfect skill use your final score may differ.</li>
              <li>Commission blacklists may be incomplete or inaccurate.</li>
              <li>It can take up to a minute to compute.</li>
              <li>
                You can make up to <strong>5 requests every 20 minutes</strong>.
                Failed requests count towards this limit.
              </li>
            </ul>
            <p>
              Upload your <code>clothes_date</code> file. You can get this from the tool above or any other method of your choice. Your
              account ID is filled in from the file name. You'll see how many
              leaderboard points and places you could gain, and can download a
              CSV per mode listing every stage.
            </p>
            <FindPotentialRanksForm />
          </div>
        </section>
      </div>
    </article>
  );
}
