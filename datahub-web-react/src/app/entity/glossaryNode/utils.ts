import EntityRegistry from '@app/entity/EntityRegistry';

import { Entity, EntityType } from '@types';

export function sortGlossaryNodes(entityRegistry: EntityRegistry, nodeA?: Entity | null, nodeB?: Entity | null) {
    const nodeAName = entityRegistry.getDisplayName(EntityType.GlossaryNode, nodeA);
    const nodeBName = entityRegistry.getDisplayName(EntityType.GlossaryNode, nodeB);
    if (nodeAName === nodeBName) {
        return 0;
    }
    if (nodeAName?.startsWith('Data Platform')) {
        return -1;
    }
    if (nodeBName?.startsWith('Data Platform')) {
        return 1;
    }
    return nodeAName.localeCompare(nodeBName);
}
