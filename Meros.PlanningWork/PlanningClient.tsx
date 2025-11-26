import * as React from 'react'
import { RouteObject } from 'react-router'
import { Lite } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'


export namespace PlanningClient {

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Planning", () => import("./Changelog"));
  }
}
