import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import {
  InitiationRequestEntity, InitiationRequestGlobalConfigurationEntity, InitiationRequestOperation,
  InitiationRequestPropertyEntity, InitiationRequestQuery, PortfolioEvaluationCriteriaEntity, PrioritizationMessage, InitiationMessage, InitRequestLiteModel
} from './Meros.PortfolioExt.InitiationRequest';
import { IDomainEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { getTypeInfo } from '@framework/Reflection';
import SelectorModal from '@framework/SelectorModal';
import { Finder } from '@framework/Finder';
import { Constructor } from '@framework/Constructor';
import { EntityOperationContext, EntityOperationSettings, Operations } from '@framework/Operations';
import AutoLineModal from '@framework/AutoLineModal';
import { FontAwesomeIcon } from '@framework/Lines';
import { Lite, getToString, liteKey } from '@framework/Signum.Entities';
import { ajaxGet } from '@framework/Services';
import { ProgramEntity } from '../../Meros.Project/Program/Meros.Project.Program';
import { EntityLink } from '../../../Framework/Signum/React/Search';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { ImportComponent } from '../../../Framework/Signum/React/ImportComponent';
import { DateTime } from 'luxon'

export namespace InitiationRequestClient {

  export function start(options: { routes: RouteObject[] }): void {

    options.routes.push({ path: "/DomainComposition/:domainKey", element: <ImportComponent onImport={() => import("./Templates/DomainCompositionPage")} /> });

    Navigator.addSettings(new EntitySettings(InitiationRequestGlobalConfigurationEntity, a => import('./Templates/PortfolioGlobalConfiguratio'), { modalSize: 'xl' }));
    Navigator.addSettings(new EntitySettings(InitiationRequestEntity, a => import('./Templates/InitiationRequest'), {
      isCreableByFilterProps: props => props.parentDomain == null,
      modalSize: 'xl'
    }));
    Navigator.addSettings(new EntitySettings(InitiationRequestPropertyEntity, a => import('./Templates/InitiationRequestProperty')));
    Navigator.addSettings(new EntitySettings(PortfolioEvaluationCriteriaEntity, a => import('./Templates/PortfolioEvaluationCriteria')));


    Constructor.registerConstructor(InitiationRequestEntity, async props => {
      var from = props?.fromDomain;

      if (from == null) {
        const type = ProgramEntity.isLite(props?.parentDomain) ? getTypeInfo(ProjectEntity) :
          await SelectorModal.chooseType([
            getTypeInfo(ProgramEntity),
            getTypeInfo(ProjectEntity)
          ], { title: InitiationRequestEntity.nicePropertyName(a => a.fromDomain) });

        if (type == null)
          return undefined;

        from = await Finder.find<IDomainEntity>({ queryName: type }, { title: InitiationRequestEntity.nicePropertyName(a => a.fromDomain) });

        if (from == null)
          return undefined;
      }

      if (ProgramEntity.isLite(from))
        return Operations.API.constructFromLite(from, InitiationRequestOperation.CreateInitiationRequestFromProgram).then(e => { if (e) Object.assign(e.entity, props); return e; });
      else if (ProjectEntity.isLite(from))
        return Operations.API.constructFromLite(from, InitiationRequestOperation.CreateInitiationRequestFromProject).then(e => { if (e) Object.assign(e.entity, props); return e; });
      else
        throw new Error("Unexpected " + from.EntityType);
    });

    Finder.addSettings({
      queryName: InitiationRequestQuery.InitRequestParents,
      defaultFilters: [],
    });


    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateInitiationRequestFromProgram, {
      isVisible: () => false,
    }));


    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.CreateInitiationRequestFromProject, {
      isVisible: () => false,
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Rollback, {
      hideOnCanExecute: true,
      icon: 'undo',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.BackToRequester, {
      hideOnCanExecute: true,
      icon: <FontAwesomeIcon icon='paper-plane' flip={"horizontal"} className="fa-fw icon" />,
      color: 'warning',
      outline: true,
      commonOnClick: async oc => {
        var message = await AutoLineModal.show({
          message: InitiationMessage.IsThereAnyInformationYouWouldLikeToShareWithTheRequester.niceToString(),
          propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.messageForRequester),
        });
        return oc.defaultClick(message);
      }
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Request, {
      hideOnCanExecute: true,
      icon: 'paper-plane',
      color: 'info',
      outline: false,
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.StartEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'info',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.FinishEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'primary',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Approve, {
      hideOnCanExecute: true,
      icon: 'check',
      color: 'success',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.ReopenEvaluation, {
      hideOnCanExecute: true,
      icon: 'clipboard-check',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Suspend, {
      hideOnCanExecute: true,
      icon: 'pause-circle',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Decline, {
      hideOnCanExecute: true,
      icon: 'times',
      color: 'danger',
      commonOnClick: async oc => {
        const reason = await askDeclineReason();
        return !reason ? undefined : oc.defaultClick(reason).then(r => {
          if (oc instanceof EntityOperationContext)
            oc.frame?.onClose?.()
        });
      },
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Retry, {
      hideOnCanExecute: true,
      icon: 'redo',
      color: 'warning',
    }));

    Operations.addSettings(new EntityOperationSettings(InitiationRequestOperation.Delete, {
      hideOnCanExecute: true,
    }));

    Finder.formatRules.push({
      name: "ApprovedInitiationRequest",
      isApplicable: qt => qt.key == "ApprovedInitiationRequest",
      formatter: qt => {
        return new Finder.CellFormatter((cell, ctx) => {
          var ir = cell ? cell as Lite<InitiationRequestEntity> : undefined;
          var approveDate = ir ? (ir.model as InitRequestLiteModel).approvedOn : undefined;
          return ir ? <LinkButton title={getToString(ir)} onClick={e => {
            e.preventDefault();
            Navigator.view(ir!);
          }}>{approveDate ? DateTime.fromISO(approveDate).toLocaleString() : ''} </LinkButton> : undefined
        }, false, "centered-cell");
      }
    });

  }

  export namespace API {

    export function getCustomProperties(lite: Lite<IDomainEntity>): Promise<InitiationRequestPropertyEntity[]> {
      return ajaxGet({ url: `/api/domain/customProperties/${liteKey(lite)}` });
    }

  }

  export function askDeclineReason(): Promise<string | undefined> {
    return AutoLineModal.show({
      propertyRoute: InitiationRequestEntity.propertyRouteAssert(a => a.declineReason),
      label: null,
      message: InitiationMessage.PleaseProvideTheReasonForDecliningTheRequest.niceToString(),
      allowEmptyValue: false,
      modalSize: "md",
    });
  }
}

