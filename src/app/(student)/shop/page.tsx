import { connection } from "next/server";
import { Suspense } from "react";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { requireStudent } from "@/lib/auth/viewer";
import { loadShop } from "@/lib/shop/server";
import { ShopScreen } from "./ShopScreen";

async function Content() {
  await connection();
  const v = await requireStudent();
  return <ShopScreen initial={await loadShop(v.userId)} />;
}

export default function ShopPage() {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="title-lime mb-3 text-center text-title">미니미 상점</h1>
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 font-pixel text-body text-navy-900">
          <span>갖고 싶은 아이템이 없나요? 직접 그려서 선생님께 보내요!</span>
          <PixelLink href="/pixel?idea=1" variant="reward" size="sm">
            💡 아이템 아이디어 보내기
          </PixelLink>
          <PixelLink href="/ideas" variant="ghost" size="sm">
            내가 보낸 아이디어
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <Content />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
