import * as React from 'react'
import { RouteObject } from 'react-router'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Constructor from '@framework/Constructor'
import { EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import * as AppContext from "@framework/AppContext"
import { Lite, JavascriptMessage, getToString, EntityPack, getMixin, CorruptMixin } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries'
import { EntityLink, FilterOption, SearchValue } from '@framework/Search';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import { FindOptionsAutocompleteConfig, TypeContext, AutoLine } from '@framework/Lines';
import { ColorCircle, ConsumedCostCell, ConsumedTimeCell, KeyIndicatorCell, OverallProgressCell } from './Templates/ProjectStatusReport';
import { isPermissionAuthorized, toAbsoluteUrl } from '@framework/AppContext';
import { OverlayTrigger } from 'react-bootstrap'
import { Popover } from 'react-bootstrap'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { onWidgets } from '@framework/Frames/Widgets'
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import MessageModal from '@framework/Modals/MessageModal'
import { ImportComponent } from '@framework/ImportComponent'
import { TypeaheadOptions } from '@framework/Components/Typeahead'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { useAPI } from '@framework/Hooks'
import { ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded, ProjectStatusReportEntity, ProjectStatusReportOperation, ProjectStatusReportTemplateEntity, SpecialUserQueryPermission, UserQueryMixin } from './Meros.ProjectStatusReport'
import { StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers'
import { getProject, getProjectCustomers } from '../Meros.Project/ProjectClient'
import { registerChangeLogModule } from '@framework/Basics/ChangeLogClient'


export function start(options: { routes: RouteObject[] }) {

  registerChangeLogModule("Project Status Report module", () => import("./Changelog"));

  Navigator.addSettings(new EntitySettings(ProjectStatusReportEntity, a => import('./Templates/ProjectStatusReport'), { modalSize: "xl", stickyHeader: true }));
  Navigator.addSettings(new EntitySettings(ProjectStatusReportTemplateEntity, a => import('./Templates/ProjectStatusReportTemplate')));


  Navigator.getSettings(UserQueryEntity)!.overrideView((rep) => {
    rep.insertAfterLine(u => u.includeDefaultFilters, ctx => [
      <AutoLine ctx={ctx.subCtx(UserQueryMixin).subCtx(uqm => uqm.specialUserQuery)}
        readOnly={ctx.readOnly || !isPermissionAuthorized(SpecialUserQueryPermission.ChangeSpecialUserQuery)} />,
    ]);
  });

  Operations.addSettings(new Operations.EntityOperationSettings(ProjectStatusReportOperation.SendEmail, {
    icon: "envelope",
    onClick: async eoc => {
      Navigator.view(StakeholderEmailRecipientsModel.New({ project: eoc.entity.project }))
        .then(m => {
          if (m && m.accessToken && m.stakeholders.length > 0) {
            Operations.API.executeEntity(eoc.entity, eoc.operationInfo.key, m)
              .then(() => Operations.notifySuccess());
          }
        })
    },
    contextual: {
      isVisible: () => false,
    },
    contextualFromMany: {
      isVisible: () => false,
    }
  }));

  Operations.addSettings(new EntityOperationSettings(ProjectStatusReportOperation.Generate, {
    hideOnCanExecute: false,
    color: "warning",
    icon: "gear"
  }));

  Constructor.registerConstructor(ProjectStatusReportEntity, async props => {
    var proj = props?.project ?? await getProject()

    if (proj == null)
      return undefined;

    var customers = await getProjectCustomers(proj);

    var cus = await SelectorModal.chooseLite(CustomerEntity, customers);

    if (cus == null && customers.length > 0)
      return;

    return await Operations.API.constructFromLite(proj, ProjectStatusReportOperation.NewStatusReportFromProject, cus);
  });

  Finder.formatRules.push({
    name: "ProjectProgressStatusEmbedded",
    isApplicable: qt => qt.type.name == ProjectProgressStatusEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <KeyIndicatorCell cell={cell as ProjectProgressStatusEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ProjectOverallProgressEmbedded",
    isApplicable: qt => qt.type.name == ProjectOverallProgressEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <OverallProgressCell cell={cell as ProjectOverallProgressEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ConsumedTimeStatisticsEmbedded",
    isApplicable: qt => qt.type.name == ConsumedTimeStatisticsEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <ConsumedTimeCell cell={cell as ConsumedTimeStatisticsEmbedded} /> : undefined, false, "centered-cell");
    }
  });

  Finder.formatRules.push({
    name: "ConsumedCostStatisticsEmbedded",
    isApplicable: qt => qt.type.name == ConsumedCostStatisticsEmbedded.typeName,
    formatter: qt => {
      return new Finder.CellFormatter((cell) => cell ? <ConsumedCostCell cell={cell as ConsumedCostStatisticsEmbedded} /> : undefined, false, "centered-cell");
    }
  });

}

