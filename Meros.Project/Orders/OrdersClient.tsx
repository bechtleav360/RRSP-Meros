import React from 'react'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { ExternalBillableConceptEntity, OrderBudgetModel, OrderProjectEntity, OrderMessage, OrderProjectOperation, OrderPositionBudgetModel, OrderPositionEntity, OrderPositionOperation, OrderPositionState, OrderState, DomainRoleBillingMixin } from './Meros.Project.Orders';
import { ifError } from '@framework/Globals'
import { ValidationError } from '@framework/Services'
import { Lite, SearchMessage } from '@framework/Signum.Entities'
import { ProjectEntity, ProjectMessage } from '../../Meros.Project/Meros.Project'
import StackedProgressBar from '../../Meros.Project/Templates/StackedProgressBar'
import { DomainRoleOptions } from '../../Meros.Project/ProjectClient'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { PropertyRoute } from '@framework/Reflection';

export namespace OrdersClient {

  export function start(): void {
    Navigator.addSettings(new EntitySettings(OrderProjectEntity, a => import('./Templates/OrderProject')));
    Navigator.addSettings(new EntitySettings(OrderPositionEntity, a => import('./Templates/OrderPosition')));
    Navigator.addSettings(new EntitySettings(ExternalBillableConceptEntity, a => import('./Templates/ExternalBillableConcept')));

    Operations.addSettings(new EntityOperationSettings(OrderPositionOperation.Close, {
      hideOnCanExecute: true,
      color: "warning",
    }));

    Operations.addSettings(new EntityOperationSettings(OrderPositionOperation.Reactivate, {
      hideOnCanExecute: true,
      color: "warning",
    }));

    DomainRoleOptions.registerMixin(DomainRoleBillingMixin, b => b.billing, OrderProjectEntity.tryPropertyRoute(a => a.domains[0]));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.Save, {
      onClick: eoc =>
        Operations.API.executeEntity(eoc.entity.avoidBookingOverLimit ? eoc.entity : { ...eoc.entity, maxCost: undefined! }, eoc.operationInfo.key)
          .then(eoc.onExecuteSuccess ?? (pack => {
            eoc.frame.onReload(pack);
            Operations.notifySuccess();
          }))
          .catch(ifError(ValidationError, e => eoc.frame.setError(e.modelState, "entity"))),
      contextual: {
        onClick: coc => coc.defaultClick()
      },
      contextualFromMany: {
        onClick: coc => coc.defaultClick()
      }
    }));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.Close, {
      hideOnCanExecute: true,
      color: "warning",
      confirmMessage: eoc => OrderMessage.ThisWill0AllTheOrderPositionsFromThisOrderContinue.niceToString(OrderPositionEntity.operationInfo(OrderPositionOperation.Close).niceName),
    }));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.Activate, {
      hideOnCanExecute: true,
      color: "warning",
    }));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.Reactivate, {
      hideOnCanExecute: true,
      color: "warning",
      confirmMessage: eoc => OrderMessage.ThisWill0AllTheOrderPositionsFromThisOrderContinue.niceToString(OrderPositionEntity.operationInfo(OrderPositionOperation.Reactivate).niceName),
    }));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.BackToDraft, {
      hideOnCanExecute: true,
      color: "warning",
    }));

    Operations.addSettings(new EntityOperationSettings(OrderProjectOperation.SetOrderPositionResponsible, {
      commonOnClick: async oc => {
        var user = await Finder.find({
          queryName: UserEntity,
          includeDefaultFilters: true,
        });
        if (user != null)
          await oc.defaultClick(user);
      }
    }));

    Finder.addSettings({
      queryName: OrderProjectEntity,
      formatters: {
        "BudgetOverview": new Finder.CellFormatter((a: OrderBudgetModel, ctx) => (ctx && a?.maxCost != null && a?.billedCost != null && a?.consumedCost != null) ?
          <StackedProgressBar key={ctx.row.entity?.id}
            maxValue={a.maxCost}
            maxTitle={`${OrderProjectEntity.nicePropertyName(o => o.maxCost)} : ${a.maxCost} €`}
            values={[
              {
                color: "#6BB700",
                forgroundValue: a.billedCost,
                forgroundTitle: `${OrderMessage.BilledCost.niceToString()} : ${a.billedCost} €`,
                backgroundValue: a.consumedCost,
                backgroundTitle: `${OrderMessage.ConsumedCost.niceToString()} : ${a.consumedCost} €`,
              },
            ]}
          /> : undefined, false)
      },
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.Id", operation: "EqualTo" },
            { token: "Entity.ToString", operation: "Contains" },
          ]
        },
        {
          pinned: { active: "WhenHasValue", column: 1 },
          token: OrderProjectEntity.token(a => a.customer),
        },
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 2 },
          token: OrderProjectEntity.token(a => a.state),
          value: OrderState.value("Active"),
        }
      ]
    });


    Finder.addSettings({
      queryName: OrderPositionEntity,
      formatters: {
        "BudgetOverview": new Finder.CellFormatter((a: OrderPositionBudgetModel, ctx) => a && ctx && <StackedProgressBar key={ctx.row.entity?.id}
          maxValue={a.totalMaxTime}
          maxTitle={`${OrderPositionEntity.nicePropertyName(op => op.totalMaxTime)} : ${a.totalMaxTime} hrs`}
          values={[
            {
              color: "#A66CFF",
              forgroundValue: a.externalBilledTime,
              forgroundTitle: `${OrderMessage.ExternalBilledTime.niceToString()} : ${a.externalBilledTime} hrs`,
              backgroundValue: a.externalConsumedTime,
              backgroundTitle: `${OrderMessage.ExternalConsumedTime.niceToString()} : ${a.externalConsumedTime} hrs`,
            },
            {
              color: "#2780e3",
              forgroundValue: a.internalBilledTime,
              forgroundTitle: `${OrderMessage.InternalBilledTime.niceToString()} : ${a.internalBilledTime} hrs`,
              backgroundValue: a.internalConsumedTime,
              backgroundTitle: `${OrderMessage.InternalConsumedTime.niceToString()} : ${a.internalConsumedTime} hrs`,
            }
          ]}
        />, false)
      },
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.Id", operation: "EqualTo" },
            { token: "Entity.ToString", operation: "Contains" },
          ]
        },
        {
          pinned: { active: "WhenHasValue", column: 1 },
          token: OrderPositionEntity.token(a => a.order.entity!.customer),
        },
        {
          pinned: { active: "WhenHasValue", column: 2 },
          token: OrderPositionEntity.token(a => a.order),
        },
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 3 },
          token: OrderPositionEntity.token(a => a.state),
          value: OrderPositionState.value("Active"),
        }
      ]
    });
  }

  export function findProjectOrderPosition(project: Lite<ProjectEntity>): Promise<Lite<OrderPositionEntity> | undefined> {
    return Finder.find<OrderPositionEntity>({
      queryName: OrderPositionEntity,
      filterOptions: [
        { token: OrderPositionEntity.token(o => o.order.entity!.domains).any(), value: project, pinned: { active: "WhenHasValue" } },
        { token: OrderPositionEntity.token(o => o.state), value: OrderPositionState.value("Active"), },
      ]
    });
  }
}
