#!/usr/bin/env ts-node

import { PrismaClient } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create test users
  const hashedPassword = await hash('password123', 12);

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'alice@orbit.com' },
      update: {},
      create: {
        email: 'alice@orbit.com',
        username: 'alice',
        password: hashedPassword,
        name: 'Alice Johnson',
      },
    }),
    prisma.user.upsert({
      where: { email: 'bob@orbit.com' },
      update: {},
      create: {
        email: 'bob@orbit.com',
        username: 'bob',
        password: hashedPassword,
        name: 'Bob Smith',
      },
    }),
  ]);

  console.log(`Created ${users.length} users`);

  // Create sample posts
  const posts = await Promise.all([
    prisma.post.create({
      data: {
        content: 'Just joined Orbit! Excited to connect with everyone! 🚀',
        authorId: users[0].id,
      },
    }),
    prisma.post.create({
      data: {
        content: 'Beautiful day for a walk in the park! 🌳',
        authorId: users[1].id,
      },
    }),
    prisma.post.create({
      data: {
        content: 'Working on some exciting new features for Orbit! Stay tuned! 💻',
        authorId: users[0].id,
      },
    }),
  ]);

  console.log(`Created ${posts.length} posts`);

  // Create comments
  const comments = await Promise.all([
    prisma.comment.create({
      data: {
        content: 'Welcome to Orbit, Alice! 👋',
        postId: posts[0].id,
        authorId: users[1].id,
      },
    }),
    prisma.comment.create({
      data: {
        content: 'Looks amazing! 😍',
        postId: posts[1].id,
        authorId: users[0].id,
      },
    }),
  ]);

  console.log(`Created ${comments.length} comments`);

  // Create likes
  const likes = await Promise.all([
    prisma.like.create({
      data: {
        postId: posts[0].id,
        userId: users[1].id,
      },
    }),
    prisma.like.create({
      data: {
        postId: posts[1].id,
        userId: users[0].id,
      },
    }),
  ]);

  console.log(`Created ${likes.length} likes`);

  console.log('Database seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });