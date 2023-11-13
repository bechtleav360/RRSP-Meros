import * as React from "react";
import { RouteObject } from 'react-router'
import { Lite } from "@framework/Signum.Entities";
import { ImportComponent } from '@framework/ImportComponent'
import * as Navigator from "@framework/Navigator";
import * as Finder from "@framework/Finder";
import * as Constructor from '@framework/Constructor'
import * as Operations from '@framework/Operations'
import { EntitySettings } from "@framework/Navigator";
import { ajaxGet, ajaxPost } from "@framework/Services";
import { PropertyRoute } from "@framework/Lines";
import AutoLineModal from "@framework/AutoLineModal";
import { PropertyRouteEntity } from "@framework/Signum.Basics";
import { StatementOfWorkModel, StatementOfWorkEntity, StatementOfWorkMessage, StatementOfWorkOperation, TextBlockEntity, StatementOfWorkServiceTemplateEntity, StatementOfWorkServiceEntity } from "./Meros.StatementOfWork";
import { QueryString } from "@framework/QueryString";
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'
import { EntityOperationSettings } from "@framework/Operations";
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient'

export function start(options: { routes: RouteObject[] }) {
  
  registerChangeLogModule("Statement of Work module", () => import("./Changelog"));

  Navigator.addSettings(new EntitySettings(StatementOfWorkEntity, b => import('./Templates/StatementOfWork'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(StatementOfWorkServiceEntity, b => import('./Templates/StatementOfWorkService')));
  Navigator.addSettings(new EntitySettings(StatementOfWorkServiceTemplateEntity, b => import('./Templates/StatementOfWorkServiceTemplate')));
  Navigator.addSettings(new EntitySettings(TextBlockEntity, b => import('./Templates/TextBlock'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(StatementOfWorkModel, b => import('./Templates/SOWModel')));

  Constructor.registerConstructor(StatementOfWorkEntity, async props => {

    var model = await Navigator.view(StatementOfWorkModel.New());

    if (!model)
      return;

    return await Operations.API.construct(StatementOfWorkEntity, StatementOfWorkOperation.Create, model);
  });

  Finder.registerPropertyFormatter(TextBlockEntity.tryPropertyRoute(r => r.text),
    new Finder.CellFormatter((val, ctx) => <HtmlViewer text={val} />, true));

  Operations.addSettings(new EntityOperationSettings(StatementOfWorkOperation.Generate, {
    hideOnCanExecute: true,
    color: "warning",
    icon: "gear"
  }));
}

export namespace API {
  export function getPropertyRoute(propertyRoute: PropertyRoute): Promise<PropertyRouteEntity | null> {
    return ajaxGet({ url: "/api/sow/propertyRoute?" + QueryString.stringify({ typeName: propertyRoute.parent!.rootType!.name, propertyPath: propertyRoute.propertyPath() }) });
  }
}
