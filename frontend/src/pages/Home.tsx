import { Link, Navigate } from "react-router-dom";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { useAuth } from "@/context/AuthContext";

export default function Home() {
  const { user, loading } = useAuth();

  // ⏳ Wait for auth state
  if (loading) return null;

  // 🔐 If logged in → redirect
  if (user) return <Navigate to="/dashboard" replace />;

  return (
    /* We remove the bg-[#F5F5F7] here because it's in App.tsx. 
       We keep 'relative' so blobs are positioned relative to this container.
       We use a negative margin-top to pull the background effects up behind the navbar.
    */
    <div className="relative overflow-hidden selection:bg-teal-500/20 selection:text-teal-900">
      
      {/* --- AMBIENT BACKGROUND EFFECTS --- */}
      {/* Shifted these to top-[ -88px ] or similar to ensure they 
          start at the very top of the browser window. 
      */}
      <div className="pointer-events-none absolute top-[-150px] left-[-10%] w-[600px] h-[600px] bg-teal-400/20 rounded-full blur-[120px] mix-blend-multiply opacity-70 animate-pulse-slow" />
      <div className="pointer-events-none absolute top-[-100px] right-[-5%] w-[500px] h-[500px] bg-blue-400/20 rounded-full blur-[120px] mix-blend-multiply opacity-70" />
      <div className="pointer-events-none absolute bottom-[-10%] left-[20%] w-[600px] h-[600px] bg-purple-400/20 rounded-full blur-[120px] mix-blend-multiply opacity-60" />

      <Container className="relative pt-20 pb-32 max-w-6xl z-10">
        
        {/* --- HERO SECTION --- */}
        <section className="flex flex-col items-center text-center mb-32">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/60 border border-white/40 shadow-sm backdrop-blur-md mb-8 transition-transform hover:scale-105 cursor-default">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-500"></span>
            </span>
            <span className="text-xs font-semibold uppercase tracking-wide text-gray-600">
              Student Wellness Initiative
            </span>
          </div>

          <h1 className="max-w-4xl text-5xl md:text-7xl font-semibold tracking-tight text-gray-900 leading-[1.1] mb-8 drop-shadow-sm">
            Mental clarity is the foundation of <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-blue-600">
              academic excellence.
            </span>
          </h1>

          <p className="max-w-2xl text-lg md:text-xl text-gray-500 leading-relaxed mb-10">
            A research-driven platform designed to help you identify pressure,
            assess emotional wellbeing, and find your balance—before stress
            impacts your grades.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto">
            <Link to="/signup">
              <Button className="w-full sm:w-auto px-8 py-4 text-lg rounded-full shadow-xl shadow-teal-900/10 hover:shadow-teal-900/20 hover:-translate-y-1 transition-all duration-300">
                Begin Assessment
              </Button>
            </Link>

            <Link to="/login">
              <button className="w-full sm:w-auto px-8 py-4 text-lg font-medium text-gray-700 bg-white/50 backdrop-blur-md border border-white/40 rounded-full hover:bg-white/80 transition-all duration-300">
                Log in
              </button>
            </Link>
          </div>
        </section>

        {/* --- GLASS CARD: WHY IT MATTERS --- */}
        <section className="mb-32">
          <div className="relative p-8 md:p-12 rounded-3xl bg-white/40 border border-white/50 shadow-2xl shadow-gray-200/50 backdrop-blur-xl overflow-hidden group">
            <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/40 to-transparent group-hover:left-[100%] transition-all duration-1000 ease-in-out" />
            
            <div className="grid md:grid-cols-2 gap-12 items-center">
              <div>
                <h2 className="text-3xl font-semibold text-gray-900 tracking-tight mb-6">
                  Why assessment matters
                </h2>
                <p className="text-gray-600 text-lg leading-relaxed mb-6">
                  Academic performance is inextricably linked to emotional stability.
                  Research shows that unrecognized mental pressure significantly
                  impacts memory retention and cognitive focus.
                </p>
                <div className="flex items-center gap-4 text-sm font-medium text-gray-500">
                  <div className="h-px flex-1 bg-gray-300/50"></div>
                  <span>Preventive • Private • Professional</span>
                  <div className="h-px flex-1 bg-gray-300/50"></div>
                </div>
              </div>
              
              <div className="relative h-64 bg-gradient-to-tr from-white/50 to-teal-50/50 rounded-2xl border border-white/60 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 bg-grid-slate-200/50 [mask-image:linear-gradient(0deg,white,transparent)]" />
                <div className="relative text-center space-y-2">
                   <div className="text-4xl font-bold text-gray-900">88%</div>
                   <div className="text-sm text-gray-500">of students report<br/>improved focus after<br/>identifying stressors.</div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* --- HOW IT WORKS --- */}
        <section className="mb-32">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-semibold text-gray-900 tracking-tight">
              A structured, preventive approach.
            </h2>
            <p className="mt-4 text-gray-500">
              Clear steps to understanding your mind.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: "01", title: "Create Account", desc: "Secure, private registration designed for students.", icon: "🔐" },
              { step: "02", title: "Assessment", desc: "Guided questions rooted in psychological research.", icon: "📝" },
              { step: "03", title: "Analysis", desc: "Systematic evaluation of your emotional metrics.", icon: "📊" },
              { step: "04", title: "Insight", desc: "Receive structured feedback and actionable steps.", icon: "💡" },
            ].map((item, i) => (
              <div
                key={i}
                className="group relative flex flex-col p-6 rounded-2xl bg-white/60 border border-white/60 shadow-lg shadow-gray-200/40 backdrop-blur-lg hover:-translate-y-1 hover:shadow-xl transition-all duration-300"
              >
                <div className="h-10 w-10 mb-4 rounded-full bg-teal-50 flex items-center justify-center text-xl group-hover:scale-110 transition-transform">
                  {item.icon}
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {item.desc}
                </p>
                <span className="absolute top-6 right-6 text-xs font-bold text-gray-300/80 group-hover:text-teal-500/50 transition-colors">
                  {item.step}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* --- ETHICS --- */}
        <section className="max-w-4xl mx-auto text-center mb-32">
          <div className="inline-block p-1 rounded-2xl bg-gradient-to-b from-transparent to-gray-50/50 border border-white/60 backdrop-blur-sm">
             <div className="px-10 py-12">
                <h2 className="text-2xl font-semibold text-gray-900 mb-4">
                  Ethically designed. <br/> <span className="text-gray-400">Your data remains yours.</span>
                </h2>
                <p className="text-gray-500 max-w-xl mx-auto leading-relaxed">
                  The platform is built on established mental health research methodologies.
                  Student information is encrypted, confidential, and used solely for
                  assessment purposes.
                </p>
             </div>
          </div>
        </section>

        {/* --- FOOTER CTA --- */}
{/* FINAL CTA */}
<section
  className="
    mx-auto max-w-6xl
    rounded-3xl
    px-12 py-20
    bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900
    shadow-[0_30px_80px_rgba(0,0,0,0.25)]
    relative overflow-hidden
  "
>
  {/* Ambient glow */}
  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(45,212,191,0.15),transparent_60%)]" />

  {/* Content */}
  <div className="relative z-10 text-center">
    <h2 className="text-4xl font-semibold text-white">
      Ready to understand your wellbeing?
    </h2>

    <Link to="/signup">
      <button
        className="
          mt-10
          px-10 py-4
          rounded-full
          bg-white text-slate-900
          text-lg font-semibold
          shadow-[0_10px_40px_rgba(255,255,255,0.25)]
          hover:scale-[1.02]
          hover:shadow-[0_20px_60px_rgba(255,255,255,0.35)]
          active:scale-[0.98]
          transition-all duration-300
        "
      >
        Start Assessment
      </button>
    </Link>
  </div>
</section>

      </Container>
    </div>
  );
}