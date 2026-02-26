import * as React from 'react'
import { RouteObject } from 'react-router'
import { Navigator, EntitySettings } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Operations, EntityOperationSettings } from '@framework/Operations'
import { isEntityPack, isLite, Lite, SearchMessage, toLite, getToString } from '@framework/Signum.Entities';
import { FindOptionsAutocompleteConfig, FontAwesomeIcon } from '@framework/Lines';
import { isPermissionAuthorized } from '@framework/AppContext';
import { reloadTypesInDomains,
  typeAllowedInDomain } from '@framework/Reflection'
import { Constructor } from '@framework/Constructor'
  import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import { ProgramEntity, ProgramOperation } from './Meros.Project.Program'
import { DomainState, MemberEntity, ProjectMessage, ProjectPermission } from '../Meros.Project'

export namespace ProgramClient {

  export function start(options: { routes: RouteObject[] }): void {
    
    Navigator.addSettings(new EntitySettings(ProgramEntity, a => import('./Templates/Program'), {
      isCreable: isPermissionAuthorized(ProjectPermission.CanCreateProgram) ? 'IsSearch' : 'Never',
      isViewableLite: lite => typeAllowedInDomain(ProgramEntity, lite),
      renderLite: (lite, hl) => {
        return <span><FontAwesomeIcon icon="tree" className="me-1" title={ProgramEntity.niceName()} />{hl.highlight(getToString(lite))}</span>;
      },
      autocomplete: (fo, showType) => {
        return new FindOptionsAutocompleteConfig(str => fo?.filterOptions ? fo : ({
          queryName: ProgramEntity,
          includeDefaultFilters: true,
          orderOptions: [
            { token: "Entity.ToString", orderType: "Ascending" }
          ],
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

    Constructor.registerConstructor(ProgramEntity, () => Operations.API.construct(ProgramEntity, ProgramOperation.Create))

    Operations.addSettings(new EntityOperationSettings(ProgramOperation.Delete, {
      isVisible: e => false,
    }));

    Operations.addSettings(new EntityOperationSettings(ProgramOperation.Save, {
      onClick: async eoc => {
        await eoc.defaultClick();
        reloadTypesInDomains();
      }
    }));

    Finder.addSettings({
      queryName: ProgramEntity,
      defaultFilters: [
        {
          groupOperation: "Or",
          pinned: { label: SearchMessage.Search.niceToString(), splitValue: true, active: "WhenHasValue", column: 0 },
          filters: [
            { token: "Entity.Id", operation: "EqualTo" },
            { token: "Entity.ToString", operation: "Contains" },
            { token: ProgramEntity.token(a => a.entity.name), operation: "Contains" },
          ]
        },
        {
          pinned: { label: () => ProjectMessage.OnlyActive.niceToString(), active: "Checkbox_Checked", column: 1 },
          token: ProgramEntity.token(a => a.entity.state),
          value: DomainState.value("Active"),
        }
      ],
      defaultOrders: [
        {
          token: ProgramEntity.token(a => a.name), orderType: "Ascending"
        }
      ]
    });
  }
}
