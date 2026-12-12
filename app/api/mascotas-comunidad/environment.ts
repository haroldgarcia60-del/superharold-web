type PetsEnvironment = {
  mode: 'local' | 'production'
  dataset: 'mascotas-test' | 'production'
  origins: string[]
}

export function getPetsEnvironment(): PetsEnvironment | null {
  if (
    process.env.NODE_ENV === 'development' &&
    process.env.VERCEL !== '1' &&
    process.env.SANITY_PETS_DATASET === 'mascotas-test'
  ) {
    return {
      mode: 'local',
      dataset: 'mascotas-test',
      origins: [
        'http://localhost:3000',
        'http://127.0.0.1:3000',
      ],
    }
  }

  if (
    process.env.NODE_ENV === 'production' &&
    process.env.VERCEL === '1' &&
    process.env.VERCEL_ENV === 'production' &&
    process.env.PETS_PRODUCTION_ENABLED === 'true' &&
    process.env.SANITY_PETS_DATASET === 'production'
  ) {
    return {
      mode: 'production',
      dataset: 'production',
      origins: ['https://www.superharold.es'],
    }
  }

  return null
}