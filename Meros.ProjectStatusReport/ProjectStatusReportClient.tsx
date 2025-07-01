import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { Operations, EntityOperationContext, EntityOperationSettings } from '@framework/Operations'
import { UserQueryEntity } from '@extensions/Signum.UserQueries/Signum.UserQueries'
import SelectorModal from '@framework/SelectorModal';
import { AutoLine } from '@framework/Lines';
import { ConsumedCostCell, ConsumedTimeCell, KeyIndicatorCell, OverallProgressCell } from './Templates/ProjectStatusReport';
import { ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded, ProjectStatusReportEntity, ProjectStatusReportOperation, ProjectStatusReportTemplateEntity, SpecialUserQueryPermission, UserQueryMixin } from './Meros.ProjectStatusReport'
import { StakeholderEmailRecipientsModel } from '../Meros.Project/Meros.Project'
import { CustomerEntity } from '../Meros.Project/Customers/Meros.Project.Customers'
import { ProjectClient } from '../Meros.Project/ProjectClient'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import { MeetingProtocolEntity } from '../Meros.Protocol/Meros.Protocol'
import { EntityOperations, OperationButton } from '@framework/Operations/EntityOperations'
import { isPermissionAuthorized }from '@framework/AppContext'
import { toLite } from '../../Framework/Signum/React/Signum.Entities'

export namespace ProjectStatusReportClient {
  
  
  export function start(options: { routes: RouteObject[] }): void {
  
    ChangeLogClient.registerChangeLogModule("Meros.ProjectStatusReport", () => import("./Changelog"));
  
    Navigator.addSettings(new EntitySettings(ProjectStatusReportEntity, a => import('./Templates/ProjectStatusReport'), { modalSize: "xl", stickyHeader: true }));
    Navigator.addSettings(new EntitySettings(ProjectStatusReportTemplateEntity, a => import('./Templates/ProjectStatusReportTemplate')));
  
  
    Navigator.getSettings(UserQueryEntity)!.overrideView((rep) => {
      rep.insertAfterLine(u => u.includeDefaultFilters, ctx => [
        <AutoLine ctx={ctx.subCtx(UserQueryMixin).subCtx(uqm => uqm.specialUserQuery)}
          readOnly={ctx.readOnly || !isPermissionAuthorized(SpecialUserQueryPermission.ChangeSpecialUserQuery)} />,
      ]);
    });
  
    Navigator.getSettings(MeetingProtocolEntity)!.overrideView((rep) => {
      
      var eocAddProjectStatusReport = EntityOperationContext.fromTypeContext(rep.ctx, ProjectStatusReportOperation.AddProjectStatusReport);
      if (eocAddProjectStatusReport && !rep.ctx.readOnly)
        rep.insertAfterLine(mp => mp.attachments, ctx => [
          <OperationButton eoc={eocAddProjectStatusReport} size={"sm"} ></OperationButton>,
        ]);
    });
  
    Operations.addSettings(new EntityOperationSettings(ProjectStatusReportOperation.SendEmail, {
      icon: "envelope",
      onClick: async eoc => {
        Navigator.view(StakeholderEmailRecipientsModel.New({ project: eoc.entity.project }))
          .then(m => {
            if (m && m.accessToken && m.stakeholders.length > 0) {
              Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key, m)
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
  
    Operations.addSettings(new EntityOperationSettings(ProjectStatusReportOperation.AddProjectStatusReport, {
      icon: "plus",
      isVisible: () => false,
      onClick: async eoc => {
        Operations.API.executeLite(toLite(eoc.entity), eoc.operationInfo.key)
          .then(pack => pack && eoc.frame.onReload(pack));
      },
    }));
  
    Operations.addSettings(new EntityOperationSettings(ProjectStatusReportOperation.Generate, {
      hideOnCanExecute: false,
      color: "warning",
      icon: "gear"
    }));
  
    Constructor.registerConstructor(ProjectStatusReportEntity, async props => {
      var proj = props?.project ?? await ProjectClient.getProject()
  
      if (proj == null)
        return undefined;
  
      var customers = await ProjectClient.getProjectCustomers(proj);
  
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
}

