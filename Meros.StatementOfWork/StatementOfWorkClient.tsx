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
import ValueLineModal from "@framework/ValueLineModal";
import { PropertyRouteEntity } from "@framework/Signum.Basics";
import { StatementOfWorkEntity, StatementOfWorkMessage, StatementOfWorkOperation, StatementOfWorkTemplateEntity, TextBlockEntity } from "./Meros.StatementOfWork";
import { QueryString } from "@framework/QueryString";
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'
import { EntityOperationSettings } from "@framework/Operations";

export function start(options: { routes: RouteObject[] }) {
  Navigator.addSettings(new EntitySettings(StatementOfWorkTemplateEntity, b => import('./Templates/StatementOfWorkTemplate'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(StatementOfWorkEntity, b => import('./Templates/StatementOfWork'), { modalSize: 'xl' }));
  Navigator.addSettings(new EntitySettings(TextBlockEntity, b => import('./Templates/TextBlock'), { modalSize: 'xl' }));

  Constructor.registerConstructor(StatementOfWorkEntity, async props => {

    var template = props?.template ?? await Finder.find<StatementOfWorkTemplateEntity>({ queryName: StatementOfWorkTemplateEntity });
    if (template == null)
      return undefined;

    var name = await ValueLineModal.show({
      type: { name: "string" },
      valueLineType: "TextBox",
      modalSize: "md",
      title: StatementOfWorkMessage.NewStatementOfWorkName.niceToString(),
      label: StatementOfWorkMessage.NewStatementOfWorkName.niceToString(),
    });

    if (!name)
      return;
    return await Operations.API.constructFromLite(template, StatementOfWorkOperation.NewStatementOfWorkFromTemplate, name);
  });

  Operations.addSettings(new EntityOperationSettings(StatementOfWorkOperation.NewStatementOfWorkFromTemplate, {
    commonOnClick: async coc => {

      var template = coc.getLite();

      var name = await ValueLineModal.show({
        type: { name: "string" },
        valueLineType: "TextBox",
        modalSize: "md",
        title: StatementOfWorkMessage.NewStatementOfWorkName.niceToString(),
        label: StatementOfWorkMessage.NewStatementOfWorkName.niceToString(),
      });

      if (!name)
        return;

      var pack = await Operations.API.constructFromLite(template, StatementOfWorkOperation.NewStatementOfWorkFromTemplate, name);
      if (!pack)
        return;
      Navigator.view(pack);
    }
  }));

  Finder.registerPropertyFormatter(TextBlockEntity.tryPropertyRoute(r => r.text),
    new Finder.CellFormatter((val, ctx) => <HtmlViewer text={val} />, true));

}

export namespace API {
  export function getPropertyRoute(propertyRoute: PropertyRoute): Promise<PropertyRouteEntity | null> {
    return ajaxGet({ url: "/api/sow/propertyRoute?" + QueryString.stringify({ typeName: propertyRoute.parent!.rootType!.name, propertyPath: propertyRoute.propertyPath() }) });
  }
}
