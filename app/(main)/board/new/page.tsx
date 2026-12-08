"use client";

import { useRouter } from "next/navigation";
import BoardForm from "@/components/board-form";
import { getBoardDb } from "@/lib/board";

export default function NewPostPage() {
  const router = useRouter();
  return (
    <BoardForm
      heading="글쓰기"
      submitLabel="올리기"
      initial={{ category: "bug", isPrivate: false, title: "", body: "" }}
      onSubmit={async (input) => {
        const id = await getBoardDb().create(input);
        router.replace(`/board/${id}`);
      }}
    />
  );
}
