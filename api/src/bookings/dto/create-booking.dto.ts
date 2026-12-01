import { IsIn, IsString, Matches } from 'class-validator';

const studySpaceIds = [
  'quiet-room',
  'collaboration-table',
  'window-desk',
] as const;

export class CreateBookingDto {
  @IsIn([...studySpaceIds])
  spaceId!: (typeof studySpaceIds)[number];

  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  startTime!: string;

  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  endTime!: string;
}
