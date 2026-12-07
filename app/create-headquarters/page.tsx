import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CreateHeadquartersClient } from "@/components/headquarters/create-headquarters-client";
import { getCloudHikeSession } from "@/lib/auth";
import { getUserHeadquartersFromStrapi } from "@/lib/strapi-headquarters";

export default async function CreateHeadquartersPage() {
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
  if (hqResult.ok && hqResult.data) {
    redirect("/dashboard");
  }

  return (
    <CreateHeadquartersClient
      userName={user.name}
      userEmail={user.email}
    />
  );
}
