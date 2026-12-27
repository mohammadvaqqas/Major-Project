import React, { useEffect, useState } from "react";
import { Mail, Lock, Eye, EyeOff, LogIn, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import AuthService from "@/service/authService";
import { useDispatch } from "react-redux";
import { login } from "@/redux/slices/authSlice";
import { useNavigate } from "react-router-dom";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const validateForm = () => {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = "Username or Email is required";
    }

    if (!password) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        email: email.trim(),
        password,
      };
      const response = await AuthService.Login(payload);
      if (response?.status === 200) {
        toast.success("Login successful!");
        localStorage.setItem("access_token", response.data.data?.token);
        localStorage.setItem("user", JSON.stringify(response.data.data?.user));
        dispatch(login(response.data.data?.user));
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Login failed", error);
      toast.error(
        error?.response?.data?.message || "Login failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (localStorage.getItem("access_token")) {
      navigate("/dashboard");
    }
  }, [navigate]);

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F9FAF6] text-[#1A1C1A] px-6 py-10 antialiased">
      <main className="w-full max-w-5xl rounded-[24px] bg-white border border-[#C1C8C2] shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Institutional Overview Panel */}
        <aside className="lg:col-span-6 bg-[#012D1D] text-white p-10 flex flex-col justify-between gap-8">
          <header className="flex flex-col gap-2">
            <span className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-semibold text-white text-balance">
              Maulana Azad National Urdu University
            </span>
            <h1 className="font-headline text-[22px] leading-[28px] tracking-[-0.15px] font-semibold text-[#CFFBE2] text-balance">
              NAAC Accreditation Portal
            </h1>
            <p className="text-[14px] leading-[22px] text-white/85 text-pretty mt-1">
              IQAC &amp; Departmental SSR Data Collection System
            </p>
          </header>

          <ul className="flex flex-col gap-6 my-4">
            <li className="flex items-start gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[16px] leading-[24px] font-semibold text-white">
                  Criterion-Wise SSR Workspace
                </span>
                <span className="text-[13px] leading-[18px] text-white/80 text-pretty">
                  Structured qualitative and quantitative metric entry across all
                  NAAC criteria.
                </span>
              </div>
            </li>

            <li className="flex items-start gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[16px] leading-[24px] font-semibold text-white">
                  IQAC Review &amp; Verification
                </span>
                <span className="text-[13px] leading-[18px] text-white/80 text-pretty">
                  Track departmental progress, reviewer remarks, and final SSR
                  readiness in real time.
                </span>
              </div>
            </li>

            <li className="flex items-start gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[16px] leading-[24px] font-semibold text-white">
                  Centralized Evidence Vault
                </span>
                <span className="text-[13px] leading-[18px] text-white/80 text-pretty">
                  Attach supporting documents and track departmental submission
                  readiness.
                </span>
              </div>
            </li>
          </ul>

          <div className="pt-4 border-t border-white/15 flex items-center justify-between gap-4">
            <span className="font-mono text-[12px] leading-[16px] font-medium text-[#CFFBE2]">
              NAAC SSR • INSTITUTIONAL PORTAL
            </span>
            <span className="font-mono text-[12px] leading-[16px] font-medium text-white/75">
              MANUU HYDERABAD
            </span>
          </div>
        </aside>

        {/* Right Unified Sign-In Panel */}
        <section className="lg:col-span-6 p-10 flex flex-col justify-between gap-8 bg-white">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-[28px] leading-[36px] tracking-[-0.25px] font-semibold text-[#1A1C1A]">
                Sign in to your account
              </h2>
              <p className="text-[16px] leading-[24px] text-[#414844] text-pretty">
                Use your institutional Admin or Department HOD credentials
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="flex flex-col gap-6"
              noValidate
            >
              {/* Username / Email */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="email"
                  className="inline-flex items-center gap-1.5 text-[14px] leading-[20px] tracking-[0.1px] font-medium text-[#1A1C1A]"
                >
                  <Mail
                    className="w-4 h-4 text-[#414844]"
                    aria-hidden="true"
                  />
                  <span>Username or Email Address</span>
                </label>
                <input
                  id="email"
                  name="username"
                  type="text"
                  autoComplete="username"
                  placeholder="e.g. manuu.csit"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) {
                      setErrors({ ...errors, email: "" });
                    }
                  }}
                  aria-invalid={!!errors.email}
                  disabled={isLoading}
                  className={`w-full rounded-[12px] bg-[#F3F4F1] border px-4 py-4 text-[16px] leading-[24px] text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:outline-none focus:ring-1 transition-colors duration-150 ${
                    errors.email
                      ? "border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]"
                      : "border-[#C1C8C2] focus:border-[#012D1D] focus:ring-[#012D1D]"
                  }`}
                />
                {errors.email && (
                  <p className="text-[13px] leading-[18px] text-[#BA1A1A]">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="flex flex-col gap-2">
                <label
                  htmlFor="password"
                  className="inline-flex items-center gap-1.5 text-[14px] leading-[20px] tracking-[0.1px] font-medium text-[#1A1C1A]"
                >
                  <Lock
                    className="w-4 h-4 text-[#414844]"
                    aria-hidden="true"
                  />
                  <span>Password</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) {
                        setErrors({ ...errors, password: "" });
                      }
                    }}
                    aria-invalid={!!errors.password}
                    disabled={isLoading}
                    className={`w-full rounded-[12px] bg-[#F3F4F1] border pl-4 pr-12 py-4 text-[16px] leading-[24px] text-[#1A1C1A] placeholder:text-[#414844]/70 focus:bg-white focus:outline-none focus:ring-1 transition-colors duration-150 ${
                      errors.password
                        ? "border-[#BA1A1A] focus:border-[#BA1A1A] focus:ring-[#BA1A1A]"
                        : "border-[#C1C8C2] focus:border-[#012D1D] focus:ring-[#012D1D]"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    disabled={isLoading}
                    tabIndex={-1}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-full text-[#414844] hover:bg-[#E8E8E5] hover:text-[#1A1C1A] absolute right-2 transition-colors duration-150 cursor-pointer"
                  >
                    {showPassword ? (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-[13px] leading-[18px] text-[#BA1A1A]">
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isLoading}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#012D1D] text-white px-8 py-4 text-[14px] leading-[20px] tracking-[0.1px] font-medium transition-colors duration-150 hover:bg-[#1B4332] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#012D1D] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2
                      className="w-4 h-4 animate-spin"
                      aria-hidden="true"
                    />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" aria-hidden="true" />
                    <span>Sign In</span>
                  </>
                )}
              </button>
            </form>
          </div>

          <footer className="pt-6 border-t border-[#C1C8C2] text-center">
            <p className="text-[13px] leading-[18px] text-[#414844] text-pretty">
              For account access or password resets, contact the University IQAC
              Cell.
            </p>
          </footer>
        </section>
      </main>
    </div>
  );
};

export default Login;
