import * as React from "react";
import { RouteObject } from 'react-router'
import { Lite } from "@framework/Signum.Entities";
import { ImportComponent } from '@framework/ImportComponent'
import * as Navigator from "@framework/Navigator";
import { EntitySettings } from "@framework/Navigator";
import { ajaxGet, ajaxPost } from "@framework/Services";
import { PropertyRoute } from "@framework/Lines";
import { PropertyRouteEntity } from "@framework/Signum.Basics";
import { ServiceTemplateEntity, StatementOfWorkTemplateEntity } from "./Meros.StatementOfWork";

export function start(options: { routes: RouteObject[] }) {
  Navigator.addSettings(new EntitySettings(ServiceTemplateEntity, b => import('./Templates/ServiceTemplate')));
  Navigator.addSettings(new EntitySettings(StatementOfWorkTemplateEntity, b => import('./Templates/StatementOfWorkTemplate'), { modalSize: 'xl' }));
}

export namespace API {
  export function getPropertyRoute(propertyRoute: PropertyRoute): Promise<Lite<PropertyRouteEntity> | null> {
    return ajaxPost({ url: "/api/meros/getPropertyRoute" }, propertyRoute);
  }
}
