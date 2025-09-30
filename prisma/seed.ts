import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with sample BYU football data...');

  // Create BYU and opponent teams
  const byu = await prisma.team.upsert({
    where: { teamId: 252 },
    update: {},
    create: {
      teamId: 252,
      school: 'BYU',
      mascot: 'Cougars',
      conference: 'Big 12',
      color: '#002E5D',
      altColor: '#C5B783',
    },
  });

  const southernIllinois = await prisma.team.upsert({
    where: { teamId: 79 },
    update: {},
    create: {
      teamId: 79,
      school: 'Southern Illinois',
      mascot: 'Salukis',
      conference: 'FCS',
      color: '#7C2529',
      altColor: '#000000',
    },
  });

  const smu = await prisma.team.upsert({
    where: { teamId: 2567 },
    update: {},
    create: {
      teamId: 2567,
      school: 'SMU',
      mascot: 'Mustangs',
      conference: 'ACC',
      color: '#C8102E',
      altColor: '#0033A0',
    },
  });

  const wyoming = await prisma.team.upsert({
    where: { teamId: 2751 },
    update: {},
    create: {
      teamId: 2751,
      school: 'Wyoming',
      mascot: 'Cowboys',
      conference: 'Mountain West',
      color: '#492F24',
      altColor: '#FFC425',
    },
  });

  const kansasState = await prisma.team.upsert({
    where: { teamId: 2306 },
    update: {},
    create: {
      teamId: 2306,
      school: 'Kansas State',
      mascot: 'Wildcats',
      conference: 'Big 12',
      color: '#512888',
      altColor: '#FFFFFF',
    },
  });

  console.log('✅ Teams created');

  // 2025 Season Games
  const game1 = await prisma.game.upsert({
    where: { gameId: 401628501 },
    update: {},
    create: {
      gameId: 401628501,
      season: 2025,
      week: 1,
      seasonType: 'regular',
      date: new Date('2025-08-30T19:00:00Z'),
      homeTeamId: byu.teamId,
      homeScore: 41,
      awayTeamId: southernIllinois.teamId,
      awayScore: 13,
      venue: 'LaVell Edwards Stadium',
      neutralSite: false,
      conferenceGame: false,
      completed: true,
    },
  });

  const game2 = await prisma.game.upsert({
    where: { gameId: 401628502 },
    update: {},
    create: {
      gameId: 401628502,
      season: 2025,
      week: 2,
      seasonType: 'regular',
      date: new Date('2025-09-06T15:30:00Z'),
      homeTeamId: byu.teamId,
      homeScore: 18,
      awayTeamId: smu.teamId,
      awayScore: 15,
      venue: 'LaVell Edwards Stadium',
      neutralSite: false,
      conferenceGame: false,
      completed: true,
    },
  });

  const game3 = await prisma.game.upsert({
    where: { gameId: 401628503 },
    update: {},
    create: {
      gameId: 401628503,
      season: 2025,
      week: 3,
      seasonType: 'regular',
      date: new Date('2025-09-14T19:00:00Z'),
      homeTeamId: wyoming.teamId,
      homeScore: 13,
      awayTeamId: byu.teamId,
      awayScore: 34,
      venue: 'War Memorial Stadium',
      neutralSite: false,
      conferenceGame: false,
      completed: true,
    },
  });

  const game4 = await prisma.game.upsert({
    where: { gameId: 401628504 },
    update: {},
    create: {
      gameId: 401628504,
      season: 2025,
      week: 4,
      seasonType: 'regular',
      date: new Date('2025-09-21T19:00:00Z'),
      homeTeamId: byu.teamId,
      homeScore: 38,
      awayTeamId: kansasState.teamId,
      awayScore: 9,
      venue: 'LaVell Edwards Stadium',
      neutralSite: false,
      conferenceGame: true,
      completed: true,
    },
  });

  console.log('✅ Games created');

  // Team stats for BYU Game 1 vs Southern Illinois
  await prisma.teamGameStats.upsert({
    where: {
      gameId_teamId: {
        gameId: game1.gameId,
        teamId: byu.teamId,
      },
    },
    update: {},
    create: {
      gameId: game1.gameId,
      teamId: byu.teamId,
      points: 41,
      totalYards: 468,
      yardsPerPlay: 6.2,
      successRate: 0.58,
      offensivePPA: 0.385,
      defensivePPA: -0.142,
      explosiveness: 1.89,
      rushingAttempts: 42,
      rushingYards: 201,
      rushingTDs: 3,
      passingAttempts: 28,
      passingYards: 267,
      passingTDs: 2,
      completions: 19,
      interceptions: 0,
      turnovers: 0,
      fumblesLost: 0,
      thirdDownAttempts: 12,
      thirdDownConversions: 7,
      fourthDownAttempts: 2,
      fourthDownConversions: 1,
      penalties: 5,
      penaltyYards: 45,
      possessionTime: 1920, // 32 minutes
    },
  });

  // BYU Game 2 vs SMU
  await prisma.teamGameStats.upsert({
    where: {
      gameId_teamId: {
        gameId: game2.gameId,
        teamId: byu.teamId,
      },
    },
    update: {},
    create: {
      gameId: game2.gameId,
      teamId: byu.teamId,
      points: 18,
      totalYards: 359,
      yardsPerPlay: 5.1,
      successRate: 0.42,
      offensivePPA: 0.156,
      defensivePPA: -0.089,
      explosiveness: 1.34,
      rushingAttempts: 35,
      rushingYards: 145,
      rushingTDs: 1,
      passingAttempts: 31,
      passingYards: 214,
      passingTDs: 1,
      completions: 18,
      interceptions: 1,
      turnovers: 2,
      fumblesLost: 1,
      thirdDownAttempts: 14,
      thirdDownConversions: 5,
      fourthDownAttempts: 1,
      fourthDownConversions: 0,
      penalties: 7,
      penaltyYards: 62,
      possessionTime: 1680, // 28 minutes
    },
  });

  // BYU Game 3 at Wyoming
  await prisma.teamGameStats.upsert({
    where: {
      gameId_teamId: {
        gameId: game3.gameId,
        teamId: byu.teamId,
      },
    },
    update: {},
    create: {
      gameId: game3.gameId,
      teamId: byu.teamId,
      points: 34,
      totalYards: 412,
      yardsPerPlay: 6.8,
      successRate: 0.53,
      offensivePPA: 0.298,
      defensivePPA: -0.187,
      explosiveness: 1.76,
      rushingAttempts: 38,
      rushingYards: 178,
      rushingTDs: 2,
      passingAttempts: 24,
      passingYards: 234,
      passingTDs: 2,
      completions: 17,
      interceptions: 0,
      turnovers: 1,
      fumblesLost: 1,
      thirdDownAttempts: 10,
      thirdDownConversions: 6,
      fourthDownAttempts: 0,
      fourthDownConversions: 0,
      penalties: 4,
      penaltyYards: 35,
      possessionTime: 1860, // 31 minutes
    },
  });

  // BYU Game 4 vs Kansas State
  await prisma.teamGameStats.upsert({
    where: {
      gameId_teamId: {
        gameId: game4.gameId,
        teamId: byu.teamId,
      },
    },
    update: {},
    create: {
      gameId: game4.gameId,
      teamId: byu.teamId,
      points: 38,
      totalYards: 445,
      yardsPerPlay: 7.2,
      successRate: 0.61,
      offensivePPA: 0.412,
      defensivePPA: -0.215,
      explosiveness: 2.01,
      rushingAttempts: 40,
      rushingYards: 195,
      rushingTDs: 3,
      passingAttempts: 26,
      passingYards: 250,
      passingTDs: 2,
      completions: 19,
      interceptions: 0,
      turnovers: 0,
      fumblesLost: 0,
      thirdDownAttempts: 11,
      thirdDownConversions: 8,
      fourthDownAttempts: 1,
      fourthDownConversions: 1,
      penalties: 3,
      penaltyYards: 25,
      possessionTime: 2040, // 34 minutes
    },
  });

  console.log('✅ Team stats created');

  // Summary
  const teamCount = await prisma.team.count();
  const gameCount = await prisma.game.count();
  const statsCount = await prisma.teamGameStats.count();

  console.log('\n📊 Seed complete!');
  console.log(`   Teams: ${teamCount}`);
  console.log(`   Games: ${gameCount}`);
  console.log(`   Team Stats: ${statsCount}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });