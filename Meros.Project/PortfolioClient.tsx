import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { Lite } from '@framework/Signum.Entities';
import {
  PortfolioEntity,
  ProgramEntity,
  MemberEntity, ProjectMessage, ProjectPermission, 
  ProjectProgramOperation
} from './Meros.Project';
import { FindOptionsAutocompleteConfig } from '@framework/Lines';
import { isPermissionAuthorized } from '@framework/AppContext';

export namespace PortfolioClient {
  export function start(options: { routes: RouteObject[] }): void {
    Navigator.addSettings(new EntitySettings(ProgramEntity, a => import('./Templates/Program'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'IsSearch' : 'Never',
      modalMaxWidth: true,
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: ProgramEntity,
          includeDefaultFilters: true,
          filterOptions: [str ? null : {
            token: ProgramEntity.token(a => a.entity).expression<Lite<MemberEntity>>("MyMember"),
            operation: "DistinctTo",
            value: null
          }]
        }), {
          minLength: 0,
          showType: showType,
          notFoundMessage: fo?.filterOptions ? undefined : ProjectMessage.No0AssignedToYou.niceToString(ProgramEntity.nicePluralName())
        })
      }
    }));

    Navigator.addSettings(new EntitySettings(PortfolioEntity, a => import('./Templates/Portfolio'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProject) ? 'IsSearch' : 'Never',
      modalMaxWidth: true,
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: PortfolioEntity,
          includeDefaultFilters: true,
          filterOptions: [str ? null : {
            token: PortfolioEntity.token(a => a.entity).expression<Lite<MemberEntity>>("MyMember"),
            operation: "DistinctTo",
            value: null
          }]
        }), {
          minLength: 0,
          showType: showType,
          notFoundMessage: fo?.filterOptions ? undefined : ProjectMessage.No0AssignedToYou.niceToString(PortfolioEntity.nicePluralName())
        })
      }
    }));

    Operations.addSettings(new EntityOperationSettings(ProjectProgramOperation.MoveToProgram, {
      hideOnCanExecute: true,
      isVisible: e => false,
      icon: 'arrow-turn-down-right',
      color: 'warning',
      onClick: async eoc => {
        var program = await Finder.find({
          queryName: ProgramEntity,
        });
        return program && eoc.defaultClick(program);
      }
    }));
  }
}
