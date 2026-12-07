"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import BoardForm from "@/components/board-form";
import { useApp } from "@/components/app-context";
import { getBoardDb, type Post } from "@/lib/board";

export default function EditPostPage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { userId } = useApp();
  const [post, setPost] = useState<Post | null | undefined>(undefined);

  useEffect(() => {
    getBoardDb()
      .get(id)
      .then(setPost)
      .catch(() => setPost(null));
  }, [id]);

  if (post === undefined) return <p className="empty">불러오는 중입니다.</p>;
  if (!post || post.userId !== userId) return <p className="empty">고칠 수 있는 글이 아닙니다.</p>;
  return (
    <BoardForm
      heading="글 고치기"
      submitLabel="저장"
      initial={{ category: post.category, isPrivate: post.isPrivate, title: post.title, body: post.body }}
      onSubmit={async (input) => {
        await getBoardDb().update(id, input);
        router.replace(`/board/${id}`);
      }}
    />
  );
}
