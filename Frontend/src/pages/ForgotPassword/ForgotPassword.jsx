import { Link } from "react-router-dom";
import { Container } from "../../components/ui";

import "./ForgotPassword.css";

const ForgotPassword = () => {
  return (
    <section className="section-pad py-10 md:py-14">
      <Container className="max-w-xl">
        <div className="glass rounded-3xl p-6 sm:p-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
            Account recovery
          </p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-950 dark:text-white">Reset your password</h1>
          
          <div className="my-8 py-6 bg-slate-100 dark:bg-white/5 rounded-2xl">
            <p className="text-slate-700 dark:text-slate-300 font-medium">
              Password reset feature coming soon.
            </p>
          </div>

          <Link to="/login" className="inline-block text-sm font-semibold text-teal-700 dark:text-teal-300 hover:underline">
            Back to login
          </Link>
        </div>
      </Container>
    </section>
  );
};

export default ForgotPassword;
