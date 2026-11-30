import { z } from 'zod';

export const assessThreatSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  districtName: z.string().max(100).optional(),
  routeCoordinates: z
    .array(
      z.object({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      })
    )
    .max(500)
    .optional(),
  isNightOverride: z.boolean().optional(),
});

export const evaluateRoutesSchema = z.object({
  origin: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  destination: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }),
  candidates: z
    .array(
      z.object({
        routeId: z.string().optional(),
        summary: z.string().min(3).max(200),
        coordinates: z.array(
          z.object({
            latitude: z.number().min(-90).max(90),
            longitude: z.number().min(-180).max(180),
          })
        ),
        distanceMeters: z.number().positive().optional(),
        durationSeconds: z.number().positive().optional(),
      })
    )
    .max(10)
    .optional(),
});

export const threatFeedbackSchema = z.object({
  assessmentId: z.string().min(1, 'Assessment ID is required'),
  userPerception: z.enum(['felt_safe', 'normal', 'cautious', 'felt_threatened']),
  actualIncidentOccurred: z.boolean(),
  incidentType: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});

export const datasetIngestSchema = z.object({
  datasetType: z.enum(['ncrb', 'osm', 'nirbhaya_hazard', 'environmental']),
  records: z.array(z.unknown()).min(1).max(5000),
});
