import * as React from 'react'
import { RouteObject } from 'react-router'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { Lite } from '@framework/Signum.Entities';
import { ajaxGet } from '../../../Framework/Signum/React/Services';
import { SmallProfilePhoto } from '../../../Framework/Extensions/Signum.Authorization/Templates/ProfilePhoto';

export function start(options: { routes: RouteObject[] }) {

}

export function CollaboratedUsers(p: { connections?: PSCConnnection[] | null }) {
  return (<div className='d-flex'>{p.connections?.map((c, i) => <span className='me-1' key={i} style={{ opacity: c.focusedId ? 1 : 0.5 }}><SmallProfilePhoto user={c.user} /></span>)}</div>)
}

export interface PSCConnnection {
  connectionId: string;
  projectId: string;
  user: Lite<UserEntity>;
  focusedId?: string;
}
