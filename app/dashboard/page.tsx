import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { getCloudHikeSession } from "@/lib/auth";
import {
  getUserHeadquartersFromStrapi,
  getUserHeadquartersListFromStrapi,
} from "@/lib/strapi-headquarters";
import { getAgentsFromStrapi } from "@/lib/strapi-agents";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("ch_auth_token")?.value;

  if (!token) {
    redirect("/sign-in");
  }

  const user = await getCloudHikeSession(token).catch(() => null);
  if (!user?.email) {
    redirect("/sign-in");
  }

  const hqResult = await getUserHeadquartersFromStrapi(user.email);
  if (!hqResult.ok || !hqResult.data) {
    redirect("/create-headquarters");
  }

  const [hqListResult, agentsResult] = await Promise.all([
    getUserHeadquartersListFromStrapi(user.email),
    getAgentsFromStrapi(),
  ]);
  const headquartersList =
    hqListResult.ok && hqListResult.data.length > 0
      ? hqListResult.data
      : [hqResult.data];
  const initialAgents = agentsResult.ok ? agentsResult.data : [];

  return (
    <DashboardClient
      user={user}
      headquarters={hqResult.data}
      headquartersList={headquartersList}
      initialAgents={initialAgents}
    />
  );
}
