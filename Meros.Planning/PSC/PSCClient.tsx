import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Lite } from '@framework/Signum.Entities';
import { ajaxGet } from '../../../Framework/Signum/React/Services';

export function start(options: { routes: RouteObject[] }) {

}

export interface GoalConnnection {
  connectionId: string;
  projectId: string;
  user: Lite<UserEntity>;
  focusedId?: string;
}
