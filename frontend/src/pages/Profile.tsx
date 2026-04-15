import { useEffect, useState } from "react";
import { Container } from "@/components/Common/Container";
import { useAuth } from "@/context/AuthContext";
import { getAssessmentHistory } from "@/services/assessment.service";
import { getProfile } from "@/services/profile.service";
import {
  ProfileInfoCard,
  AssessmentSummary,
  AssessmentChart,
  AssessmentHistoryCarousel,
} from "@/components/Profile";

interface ProfileData {
  id: string;
  email: string;
  full_name: string;
  date_of_birth?: string;
  college_name?: string;
  course_name?: string;
  course_year?: number;
  created_at: string;
}

interface AssessmentHistoryItem {
  id: string;
  completed_at: string;
  normalized_score: number;
  pressure_level: string;
}

export default function Profile() {
  const { user, initializing } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [history, setHistory] = useState<AssessmentHistoryItem[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!user || user.isDemo) {
      setLoadingProfile(false);
      setLoadingHistory(false);
      return;
    }
    const fetchData = async () => {
      try {
        const [profileData, historyData] = await Promise.all([
          getProfile(),
          getAssessmentHistory(),
        ]);
        console.log("Profile:", profileData);
        console.log("Assessments:", historyData);
        setProfile(profileData);
        setHistory(historyData);
      } catch (error) {
        console.error("Failed to fetch profile/history:", error);
      } finally {
        setLoadingProfile(false);
        setLoadingHistory(false);
      }
    };
    fetchData();
  }, [user]);

  if (initializing) {
    return (
      <Container className="pt-16 pb-32 max-w-3xl">
        <p className="text-center text-gray-600">Loading...</p>
      </Container>
    );
  }

  if (!user) {
    return (
      <Container className="pt-16 pb-32 max-w-3xl">
        <p className="text-center text-gray-600">Please log in to view your profile.</p>
      </Container>
    );
  }

  return (
    <Container className="pt-16 pb-32 max-w-6xl">
      <div className="mb-14">
        <h1 className="text-4xl font-semibold text-gray-900">
          Profile
        </h1>
        <p className="mt-4 text-gray-600 max-w-3xl leading-relaxed">
          View your account information and track your assessment progress.
        </p>
      </div>

      {/* ACCOUNT INFORMATION */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Account Information
        </h2>
        
        {loadingProfile ? (
          <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8">
            <p className="text-gray-600">Loading profile...</p>
          </div>
        ) : (
          <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <ProfileInfoCard label="Name" value={profile?.full_name} />
              <ProfileInfoCard label="Email" value={profile?.email} />
              <ProfileInfoCard label="College" value={profile?.college_name} />
              <ProfileInfoCard label="Course" value={profile?.course_name} />
              <ProfileInfoCard label="Year" value={profile?.course_year} />
              <ProfileInfoCard 
                label="Date of Birth" 
                value={profile?.date_of_birth ? new Date(profile.date_of_birth).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                }) : null}
              />
            </div>
          </div>
        )}
      </section>

      {/* ASSESSMENT OVERVIEW */}
      <section className="mb-12">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Assessment Overview
        </h2>
        
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <AssessmentSummary 
            totalAssessments={history.length} 
            loading={loadingHistory}
          />
          <div className="lg:col-span-2">
            <AssessmentChart 
              assessments={history} 
              loading={loadingHistory}
            />
          </div>
        </div>
      </section>

      {/* ASSESSMENT HISTORY */}
      <section>
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Assessment History
        </h2>
        
        <AssessmentHistoryCarousel 
          assessments={history} 
          loading={loadingHistory}
        />
      </section>
    </Container>
  );
}
