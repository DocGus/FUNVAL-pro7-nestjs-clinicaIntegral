import { Module } from '@nestjs/common';
import { ClinicAuthorizationPolicy } from './clinic-authorization.policy.js';

@Module({ providers: [ClinicAuthorizationPolicy] })
export class CommonModule {}
