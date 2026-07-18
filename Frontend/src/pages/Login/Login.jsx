import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Globe2, LockKeyhole, Mail } from "lucide-react";
import { motion } from "framer-motion";
import { useDispatch } from "react-redux";
import toast from "react-hot-toast";

import { Button, Container } from "../../components/ui";
import { authApi } from "../../services/api";
import { loginSuccess } from "../../redux/authSlice";
import { signInWithProvider } from "../../services/supabaseAuth";
import logoImg from "../../assets/images/logo.png";
import logoIcon from "../../assets/images/logo_icon.png";

import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const [formData, setFormData] = useState({ email: "", password: "", remember: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("oauth") === "success") {
      const checkOAuth = async () => {
        try {
          const { data } = await authApi.me();
          if (data.success && data.user) {
            finishLogin(data.user);
          } else {
            toast.error("Google authentication failed. Please try again.");
          }
        } catch {
          toast.error("Google authentication failed. Please try again.");
        }
      };
      checkOAuth();
    } else if (params.get("oauth") === "supabase") {
      const handleSupabaseOAuth = async () => {
        try {
          const { default: supabase } = await import("../../lib/supabase");
          const { data: { session } } = await supabase.auth.getSession();
          if (session && session.access_token) {
            console.log("[Supabase OAuth Frontend] Exchanging Supabase session token with Backend...");
            const { data } = await authApi.supabaseLogin({ token: session.access_token });
            if (data.success && data.user) {
              finishLogin(data.user);
            } else {
              toast.error("OAuth authentication failed. Please try again.");
            }
          } else {
            toast.error("No active Supabase session found.");
          }
        } catch (err) {
          console.error("Supabase OAuth error:", err);
          toast.error(err.response?.data?.message || "OAuth authentication failed.");
        }
      };
      handleSupabaseOAuth();
    } else if (params.get("error")) {
      toast.error(params.get("error"));
    }
  }, []);

  const handleGoogleLogin = async () => {
    try {
      console.log("[Supabase OAuth] Initiating Google sign-in...");
      await signInWithProvider("google");
    } catch (err) {
      toast.error("Failed to start Google login");
    }
  };

  const handleLinkedInLogin = async () => {
    try {
      console.log("[Supabase OAuth] Initiating LinkedIn sign-in...");
      await signInWithProvider("linkedin");
    } catch (err) {
      toast.error("Failed to start LinkedIn login");
    }
  };

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData({ ...formData, [name]: type === "checkbox" ? checked : value });
  };

  const finishLogin = (user) => {
    dispatch(loginSuccess(user));
    toast.success("Login successful");
    navigate(user?.role === "admin" ? "/admin" : user?.role === "employer" ? "/employer/dashboard" : "/student/dashboard");
  };

  const handlePasswordLogin = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      const { data } = await authApi.login({ email: formData.email, password: formData.password });
      finishLogin(data.user);
    } catch (error) {
      const errData = error.response?.data;
      toast.error(errData?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-10 md:py-14">
      <Container className="max-w-[900px] grid items-center gap-x-8 gap-y-6 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
            Welcome back
          </p>
          <h1 className="mt-4 text-4xl font-extrabold text-slate-950 dark:text-white sm:text-6xl">
            Sign in to manage your career moves.
          </h1>
          <div className="mt-5 rounded-3xl bg-white p-6 shadow-xl dark:bg-white/10">
            <motion.div
              animate={{ y: [0, -8, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="flex items-center gap-4"
            >
              <img 
                src={logoIcon} 
                alt="CareerNest Icon" 
                className="h-16 w-16 object-contain" 
              />
              <div>
                <p className="font-bold text-slate-950 dark:text-white">CareerNest secure access</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">Applications, dashboards, resumes, and notifications in one account.</p>
              </div>
            </motion.div>
          </div>
        </motion.div>

        <form
          onSubmit={handlePasswordLogin}
          className="glass rounded-3xl p-6 sm:p-8"
        >
          <div className="mb-6 flex flex-col items-center">
            <img 
              src={logoImg} 
              alt="CareerNest Logo" 
              className="h-10 w-auto object-contain" 
            />
          </div>

          <label className="block">
            <span className="text-sm font-semibold">Email</span>
            <span className="mt-1.5 flex min-h-11 items-center gap-3 rounded-xl bg-white px-4 dark:bg-white/10">
              <Mail size={18} className="text-teal-700" />
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="w-full bg-transparent text-sm outline-none" placeholder="you@example.com" required />
            </span>
          </label>

          <label className="mt-4 block">
            <span className="text-sm font-semibold">Password</span>
            <span className="mt-1.5 flex min-h-11 items-center gap-3 rounded-xl bg-white px-4 dark:bg-white/10">
              <LockKeyhole size={18} className="text-teal-700" />
              <input type="password" name="password" value={formData.password} onChange={handleChange} className="w-full bg-transparent text-sm outline-none" placeholder="Password" required />
            </span>
          </label>

          <div className="mt-4 flex items-center justify-between text-sm">
            <label className="flex items-center gap-2">
              <input name="remember" type="checkbox" checked={formData.remember} onChange={handleChange} />
              Remember me
            </label>
            <Link to="/forgot-password" className="font-semibold text-teal-700 dark:text-teal-300">Forgot password?</Link>
          </div>

          <Button type="submit" className="mt-5 w-full">{loading ? "Please wait..." : "Login"}</Button>

          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Button type="button" variant="secondary" onClick={handleGoogleLogin}>
              <Globe2 size={17} /> Google
            </Button>
            <Button type="button" variant="secondary" onClick={handleLinkedInLogin}>
              <span className="font-bold">in</span> LinkedIn
            </Button>
          </div>

          <p className="mt-5 text-center text-sm text-slate-600 dark:text-slate-300">
            New to CareerNest?
            <Link className="ml-2 font-bold text-teal-700 dark:text-teal-300" to="/register">Create account</Link>
          </p>
        </form>
      </Container>
    </section>
  );
};

export default Login;
