import { useParams, Link } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { FaFacebook } from "react-icons/fa";
import moviesGridImg from "../assets/movies grid.jfif";

const inputCls =
  "w-full h-12 rounded-full border border-white/15 bg-black/30 text-white text-[16px] px-5 outline-none transition-colors placeholder:text-gray-500 focus:border-[#00c3ff]";

/** Social sign-in buttons: shown for the layout, not connected yet. */
function SocialButton({ icon, label }) {
  return (
    <button
      type="button"
      title="Coming soon"
      onClick={(e) => e.preventDefault()}
      className="press w-full h-12 flex items-center justify-center gap-3 rounded-full border border-white/15 bg-white/[0.06] text-white font-semibold text-[0.95rem] hover:bg-white/[0.1]"
    >
      {icon}
      {label}
    </button>
  );
}

/** Sign in / sign up: one screen, no scrolling, no footer. */
function Authentication() {
  const { method } = useParams();
  const isRegister = method === "register";
  const action = isRegister ? "Sign up" : "Sign in";

  return (
    <section className="relative h-[100dvh] overflow-hidden flex items-center justify-center px-4 pt-16 pb-4">
      {/* Background image grid */}
      <div
        className="absolute inset-0 z-0"
        aria-hidden="true"
        style={{
          backgroundImage: `url('${moviesGridImg}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "brightness(0.35)",
          maskImage: "linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)",
          WebkitMaskImage: "linear-gradient(to bottom, transparent, black 15%, black 85%, transparent)",
        }}
      />

      <div className="relative z-10 w-full max-w-[420px] max-h-full overflow-y-auto overscroll-contain px-6 py-7 md:px-10 md:py-9 rounded-2xl bg-black/50 backdrop-blur-md border border-white/10 flex flex-col gap-5 shadow-2xl">
        <h1 className="text-[1.75rem] md:text-3xl font-bold text-white text-center">{action}</h1>

        {/* Social sign-in (not connected yet) */}
        <div className="flex flex-col gap-3">
          <SocialButton icon={<FcGoogle size={20} aria-hidden="true" />} label="Continue with Google" />
          <SocialButton icon={<FaFacebook size={20} className="text-[#1877F2]" aria-hidden="true" />} label="Continue with Facebook" />
        </div>

        <div className="flex items-center gap-3 text-[0.8rem] text-gray-500" aria-hidden="true">
          <span className="flex-1 h-px bg-white/10" />
          or
          <span className="flex-1 h-px bg-white/10" />
        </div>

        <form className="flex flex-col gap-3 w-full" onSubmit={(e) => e.preventDefault()}>
          <input type="email" autoComplete="email" aria-label="Email" placeholder="Email" className={inputCls} />
          <input
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            aria-label="Password"
            placeholder="Password"
            className={inputCls}
          />
          {isRegister && (
            <input type="password" autoComplete="new-password" aria-label="Confirm password" placeholder="Confirm password" className={inputCls} />
          )}

          {!isRegister && (
            <div className="flex items-center justify-between text-[#b3b3b3] text-[0.85rem] px-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 accent-[#00c3ff]" defaultChecked />
                <span>Remember me</span>
              </label>
              <a href="#" className="hover:underline">Forgot password?</a>
            </div>
          )}

          <button
            type="submit"
            className="press w-full h-12 rounded-full bg-[var(--accent-blue)] hover:bg-[var(--accent-hover)] text-white font-bold mt-1 transition-colors"
          >
            {action}
          </button>
        </form>

        <p className="text-[#8a8a8a] text-[0.9rem] text-center">
          {isRegister ? "Already have an account?" : "New to CinemaTM?"}
          <Link
            to={isRegister ? "/authenticate/log-in" : "/authenticate/register"}
            className="text-white font-semibold hover:underline ml-2"
          >
            {isRegister ? "Sign in" : "Sign up"}
          </Link>
        </p>
      </div>
    </section>
  );
}

export default Authentication;
