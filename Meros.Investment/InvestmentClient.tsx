import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { EntityLine, TextAreaLine } from '@framework/Lines';
import { DomainRoleInvestmentMixin, InternalProjectModel, InvestmentEntity, InvestmentMessage, InvestmentOperation, InvestmentState, OrderPositionInvestmentMixin } from './Meros.Investment'
import AutoLineModal from '@framework/AutoLineModal';
import { DomainRoleOptions, ProjectClient } from '../Meros.Project/ProjectClient'
import { OrderPositionEntity } from '../Meros.Project/Orders/Meros.Project.Orders'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient';
import HtmlViewer from '../Meros.Project/Templates/HtmlViewer'

export namespace InvestmentClient {
  
  
  
  export function start(options: { routes: RouteObject[] }): void {
    ChangeLogClient.registerChangeLogModule("Meros.Investment", () => import("./Changelog"));
  
    Navigator.addSettings(new EntitySettings(InvestmentEntity, b => import('./Templates/Investment')));
    Navigator.addSettings(new EntitySettings(InternalProjectModel, b => import('./Templates/InternalProjectModel'), { modalSize: 'md' }));

    DomainRoleOptions.registerMixin(DomainRoleInvestmentMixin, b => b.investment, InvestmentEntity.propertyRouteAssert(a => a.project));

    Finder.addSettings({
      queryName: InvestmentEntity,
      formatters: {
        "Year": new Finder.CellFormatter((cell, ctx) => {
          let numberFormat = new Intl.NumberFormat('en-US', {
            minimumIntegerDigits: 4,
            maximumFractionDigits: 0,
            useGrouping: false
          });
          return cell && <span>{numberFormat.format(cell)}</span>
        }, true)
      }
    });
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Save, {
      hideOnCanExecute: true,
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Delete, {
      hideOnCanExecute: true,
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Clone, {
      hideOnCanExecute: true,
      icon: "clone",
      iconColor: "#FF8F00"
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Generate, {
      hideOnCanExecute: true,
      icon: "file-pdf",
      color: "warning",
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.RequestToApprove, {
      hideOnCanExecute: true,
      icon: "send",
      iconColor: "success"
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Approve, {
      hideOnCanExecute: true,
      icon: "check",
      color: "success"
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Reject, {
      hideOnCanExecute: true,
      icon: "xmark",
      color: "warning",
      onClick: async coc => {
        var comment = await AutoLineModal.show({
          type: { name: "string" },
          customComponent: props => <TextAreaLine {...props} mandatory />,
          modalSize: "md",
          title: coc.textOrNiceName(),
          message: InvestmentMessage.PleaseWriteWhyYouAreRejctingTheInvestmentRequest.niceToString(),
        });
        if (comment == null)
          return;
        coc.defaultClick(comment);
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.Archive, {
      hideOnCanExecute: true,
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.AssignToProject, {
      hideOnCanExecute: true,
      icon: "file-check",
      color: "primary",
      onClick: async coc => {
  
        var project = await ProjectClient.getProject();
  
        if (project == null)
          return;
        coc.defaultClick(project);
      }
    }));

    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.CreateNewProjectAndOrderProject, {
      hideOnCanExecute: true,
      icon: "file-plus",
      color: "success",
      onClick: async coc => {
  
        var model = await Navigator.view(InternalProjectModel.New());
  
        if (model == null)
          return;
  
        coc.defaultClick(model);
      }
    }));
  
    Operations.addSettings(new EntityOperationSettings(InvestmentOperation.CreateNewOrderProject, {
      hideOnCanExecute: true,
      icon: "file-contract",
      color: "success",
      onClick: async coc => {

        var model = await Navigator.view(InternalProjectModel.New());

        if (model == null)
          return;

        coc.defaultClick(model);
      }
    }));

    Navigator.getSettings(OrderPositionEntity)?.overrideView(vr => {
      vr.insertAfterLine(op => op.type, ctx => [
        <EntityLine ctx={ctx.subCtx(OrderPositionInvestmentMixin).subCtx(m => m.investment)}
          view
          mandatory={ctx.value.type && ctx.value.type.type == 'IBOF'}
          findOptions={{
            queryName: InvestmentEntity,
            filterOptions: [
              { token: InvestmentEntity.token(i => i.entity.orderProject), value: ctx.value.order },
              { token: InvestmentEntity.token(i => i.entity.state), value: InvestmentState.value('Approved') }
            ]
          }}
        />
      ]);
    });
  
    Finder.registerPropertyFormatter(InvestmentEntity.tryPropertyRoute(a => a.description),
      new Finder.CellFormatter((val, ctx) => <HtmlViewer text={val} />, true));
  
  }
  
  export namespace API {
  }
}
