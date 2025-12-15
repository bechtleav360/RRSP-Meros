import React from 'react';
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { ChangeLogClient } from '@framework/Basics/ChangeLogClient'
import {
  DomainRolePortfolioExtMixin,
} from './Meros.PortfolioExt'
import { Finder } from '@framework/Finder';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { IDomainEntity, PortfolioEntity, PortfolioQuery, ProgramEntity, ProgressType, ProjectEntity, ProjectPermission, ProjectPortfolioMixin } from '../Meros.Project/Meros.Project';
import { EntityOperationContext, EntityOperationSettings, Operations } from '@framework/Operations';
import { MilestoneEntity } from '../Meros.Protocol/Meros.Protocol';
import AutoLineModal from '@framework/AutoLineModal';
import { getTypeInfo, toNumberFormat } from '@framework/Reflection';
import { OverlayTrigger, Tooltip } from 'react-bootstrap';
import { classes } from '@framework/Globals';
import { Entity, getMixin, getToString, Lite, liteKey } from '@framework/Signum.Entities';
import { Constructor } from '@framework/Constructor';
import { ImportComponent } from '@framework/ImportComponent';
import { ajaxGet } from '@framework/Services';
import { TypeContext } from '@framework/TypeContext';
import { EntityLine } from '@framework/Lines';
import { DomainRoleOptions } from '../Meros.Project/ProjectClient';
import { SubsClient } from '@extensions/Signum.Toolbar/Subs/SubsClient';
import SelectorModal from '@framework/SelectorModal';
import { PlanningRoleEntity } from '../Meros.PlanningProject/Base/Meros.PlanningProject.Base';
import { GoalEntity } from '../Meros.PlanningProject/PSC/Meros.PlanningProject.PSC';
import { PlanLevel, ProjectPlanEntity, ProjectWorkPackageEntity } from '../Meros.PlanningProject/WorkPackage/Meros.PlanningProject.WorkPackage';
import { InitiationRequestEntity, ProjectPrioritizationEntity } from './InitiationRequest/Meros.PortfolioExt.InitiationRequest';
import { PortfolioRelationshipEntity } from './PortfolioRelationship/Meros.PortfolioExt.PortfolioRelationship';
import { PlannedBudgetEntity } from './PlannedBudget/Meros.PortfolioExt.PlannedBudget';

export namespace PortfolioExtClient {

  export function start(options: { routes: RouteObject[] }): void {

    ChangeLogClient.registerChangeLogModule("Meros.Portfolio", () => import("./Changelog"));

    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.composition, InitiationRequestEntity.tryPropertyRoute(a => a.parentDomain));
    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.definition, PortfolioRelationshipEntity.tryPropertyRoute(a => a.source));
    DomainRoleOptions.registerMixin(DomainRolePortfolioExtMixin, b => b.realisation, PlannedBudgetEntity.tryPropertyRoute(a => a.domain));

    Finder.formatRules.push({
      name: "GoalProgresDTO",
      isApplicable: qt => qt.type.name == "GoalProgresDTO",
      formatter: qt => {
        return new Finder.CellFormatter((dtoCell, ctx) => {
          if (!dtoCell)
            return undefined;
          var progress = dtoCell.progress ?? 0;
          var width = Math.abs(Math.min(progress, 1) * 100);

          var formatter = toNumberFormat("P");

          function handleClick(e: React.MouseEvent<any>) {
            e.preventDefault();
            e.stopPropagation();

            Finder.explore({
              queryName: GoalEntity,
              filterOptions: [{ token: GoalEntity.token(a => a.domain), value: ctx.row.entity }]
            });
          }

          const formattedProgress = formatter.format(progress);
          return (
            <button
              type="button"
              className="d-flex border-0 bg-transparent p-0"
              onClick={handleClick}
              aria-label={`Progress: ${formattedProgress}`}>
              <div className="progress" style={{ width: 80, height: 13 }}>
                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-valuenow={progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  style={{
                    width: `${width}%`,
                    backgroundColor: progress < 0 ? 'red' : progress > 1 ? 'var(--bs-info)' : 'var(--bs-success)',
                  }}>
                  {formattedProgress}
                </div>
              </div>
            </button>
          );
        }
          , false, "centered-cell");
      }
    });

  }
}
