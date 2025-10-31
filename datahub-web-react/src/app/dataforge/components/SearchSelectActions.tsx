import React from 'react';
import OwnersDropdown from '../../entity/shared/components/styled/search/action/OwnersDropdown';
import GlossaryTermDropdown from '../../entity/shared/components/styled/search/action/GlossaryTermsDropdown';
import TagsDropdown from '../../entity/shared/components/styled/search/action/TagsDropdown';
import DomainDropdown from '../../entity/shared/components/styled/search/action/DomainsDropdown';
import DeprecationDropdown from '../../entity/shared/components/styled/search/action/DeprecationDropdown';
import { EntityType } from '../../../types.generated';
import { EntityCapabilityType } from '../../entity/Entity';
import { useEntityRegistry } from '../../useEntityRegistry';
import { DatasetRec } from '../shared';
import { SelectActionGroups } from '../../entity/shared/components/styled/search/types';
import DeleteDropdown from './actions/DeleteDropdown';

/**
 * The set of action groups that are visible by default.
 *
 * Currently, only the change tags action is implemented.
 */
const DEFAULT_ACTION_GROUPS = [
    SelectActionGroups.CHANGE_TAGS,
    SelectActionGroups.CHANGE_GLOSSARY_TERMS,
    SelectActionGroups.CHANGE_DOMAINS,
    SelectActionGroups.CHANGE_OWNERS,
    SelectActionGroups.CHANGE_DEPRECATION,
    SelectActionGroups.DELETE,
];

type Props = {
    selectedEntities: DatasetRec[];
    setSelectedEntities?: (entities: DatasetRec[]) => any;
    visibleActionGroups?: Set<SelectActionGroups>;
    refetch?: () => void;
    bulkDeleteFlag?: boolean;
    diffMap?: Map<string, string>;
    pillCountMap?: Map<string, number>;
};

/**
 * A component used for rendering a group of actions to take on a group of selected entities such
 * as changing owners, tags, domains, etc.
 */
export const SearchSelectActions = ({
    selectedEntities,
    setSelectedEntities,
    visibleActionGroups = new Set(DEFAULT_ACTION_GROUPS),
    refetch,
    bulkDeleteFlag,
    diffMap,
    pillCountMap,
}: Props) => {
    const entityRegistry = useEntityRegistry();

    /**
     * Extract the urns and entity types, which are used for a) qualifying actions
     * and b) executing actions.
     */
    const selectedEntityUrns = selectedEntities.map((entity) => entity.urn);
    const selectedEntityTypes = new Set(selectedEntities.map((entity) => entity.type));

    /**
     * Returns true if a specific capability is supported by ALL entities in a set.
     */
    const isEntityCapabilitySupported = (type: EntityCapabilityType, entityTypes: Set<EntityType>) => {
        return Array.from(entityTypes).every((entityType) =>
            entityRegistry.getSupportedEntityCapabilities(entityType).has(type),
        );
    };

    return (
        <>
            {visibleActionGroups.has(SelectActionGroups.CHANGE_OWNERS) && (
                <OwnersDropdown
                    urns={selectedEntityUrns}
                    disabled={
                        selectedEntityUrns.length === 0 ||
                        !isEntityCapabilitySupported(EntityCapabilityType.OWNERS, selectedEntityTypes)
                    }
                    refetch={refetch}
                />
            )}
            {visibleActionGroups.has(SelectActionGroups.CHANGE_GLOSSARY_TERMS) && (
                <GlossaryTermDropdown
                    urns={selectedEntityUrns}
                    disabled={
                        selectedEntityUrns.length === 0 ||
                        !isEntityCapabilitySupported(EntityCapabilityType.GLOSSARY_TERMS, selectedEntityTypes)
                    }
                    refetch={refetch}
                />
            )}
            {visibleActionGroups.has(SelectActionGroups.CHANGE_TAGS) && (
                <TagsDropdown
                    urns={selectedEntityUrns}
                    disabled={
                        selectedEntityUrns.length === 0 ||
                        !isEntityCapabilitySupported(EntityCapabilityType.TAGS, selectedEntityTypes)
                    }
                    refetch={refetch}
                />
            )}
            {visibleActionGroups.has(SelectActionGroups.CHANGE_DOMAINS) && (
                <DomainDropdown
                    urns={selectedEntityUrns}
                    disabled={
                        selectedEntityUrns.length === 0 ||
                        !isEntityCapabilitySupported(EntityCapabilityType.DOMAINS, selectedEntityTypes)
                    }
                    refetch={refetch}
                />
            )}
            {visibleActionGroups.has(SelectActionGroups.CHANGE_DEPRECATION) && (
                <DeprecationDropdown
                    urns={selectedEntityUrns}
                    disabled={
                        selectedEntityUrns.length === 0 ||
                        !isEntityCapabilitySupported(EntityCapabilityType.DEPRECATION, selectedEntityTypes)
                    }
                    refetch={refetch}
                />
            )}
            {visibleActionGroups.has(SelectActionGroups.DELETE) && (
                <DeleteDropdown
                    urns={selectedEntityUrns}
                    setSelectedEntities={setSelectedEntities}
                    disabled={selectedEntityUrns.length === 0 || !bulkDeleteFlag}
                    refetch={refetch}
                    bulkDeleteFlag={bulkDeleteFlag}
                    diffMap={diffMap}
                    pillCountMap={pillCountMap}
                />
            )}
        </>
    );
};
