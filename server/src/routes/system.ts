// Machine metrics endpoints

import os from 'node:os';
import { Router } from 'express';
import si from 'systeminformation';
import { IGNORED_FS_TYPES, IGNORED_MOUNT_PREFIXES } from '../config';
import type { Disk, Overview, ProcessInfo, Temperatures } from '../../../shared/api';

export const systemRouter = Router();

const round = (value: number, digits = 1) => Number(value.toFixed(digits));

