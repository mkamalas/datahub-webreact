import React, { useContext } from 'react';
import { CameraOutlined } from '@ant-design/icons';
import { toPng } from 'html-to-image';
import { useReactFlow } from 'reactflow';

import { StyledPanelButton } from '@app/lineageV2/controls/StyledPanelButton';
import { LineageNodesContext } from '@app/lineageV2/common';

type Props = {
    showExpandedText: boolean;
};

function downloadImage(dataUrl: string, name?: string) {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate(),
    ).padStart(2, '0')}`;

    const timeStr = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(
        now.getSeconds(),
    ).padStart(2, '0')}`;

    const fileNamePrefix = name ? `${name}_` : 'reactflow_';
    const fileName = `${fileNamePrefix}${dateStr}_${timeStr}.png`;

    const a = document.createElement('a');
    a.setAttribute('download', fileName);
    a.setAttribute('href', dataUrl);
    a.click();
}

export default function OptumDownloadLineageScreenshotButton({ showExpandedText }: Props) {
    // Optum customization - Datahub's native screenshot logic does not account for edges
    // in the screenshot bounds. This version includes edges in the screenshot area calculation.
    // It also customizes the filename to include the entity name.
    // Finally, it styles the edges to be more visible in the screenshot.
    // Ref: https://github.com/bubkoo/html-to-image/issues/516
    const { getNodes, getEdges } = useReactFlow();
    const { rootUrn, nodes } = useContext(LineageNodesContext);

    function getEdgeBounds(nodes, edges) {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        
        nodes.forEach((node) => {
            const nodeX = node.position.x;
            const nodeY = node.position.y;
            const nodeWidth = node.width || 150;
            const nodeHeight = node.height || 50;
            
            minX = Math.min(minX, nodeX);
            minY = Math.min(minY, nodeY);
            maxX = Math.max(maxX, nodeX + nodeWidth);
            maxY = Math.max(maxY, nodeY + nodeHeight);
        });
        
        edges.forEach((edge) => {
        if (edge.sourceX && edge.sourceY && edge.targetX && edge.targetY) {
                minX = Math.min(minX, edge.sourceX, edge.targetX);
                minY = Math.min(minY, edge.sourceY, edge.targetY);
                maxX = Math.max(maxX, edge.sourceX, edge.targetX);
                maxY = Math.max(maxY, edge.sourceY, edge.targetY);
            }
        });
        
        const edgePadding = 200;
        return {
            x: minX - edgePadding,
            y: minY - edgePadding,
            width: maxX - minX + edgePadding * 2,
            height: maxY - minY + edgePadding * 2,
        };
    }
    const getPreviewImage = () => {
        const reactFlowElement = document.querySelector(".react-flow") as HTMLElement;
        const reactFlowNodes = getNodes();
        const reactFlowEdges = getEdges();
        const bounds = getEdgeBounds(reactFlowNodes, reactFlowEdges);
        const imageWidth = bounds.width + 200;
        const imageHeight = bounds.height + 200;
        const viewportElement = document.querySelector(".react-flow__viewport") as HTMLElement;
        const edgePaths = reactFlowElement.querySelectorAll(
            ".react-flow__edge-path",
        );
        edgePaths.forEach((path) => {
            path.setAttribute(
                "style",
                "stroke: #b1b1b7; stroke-width: 2; fill: none;",
            );
        });
        // Get the entity name for the screenshot filename
        const rootEntity = nodes.get(rootUrn);
        const entityName = rootEntity?.entity?.name || 'lineage';
        // Clean the entity name to be safe for filename use
        const cleanEntityName = entityName.replace(/[^a-zA-Z0-9_-]/g, '_');
        toPng(viewportElement, {
            backgroundColor: "#f8f8f8",
            width: imageWidth,
            height: imageHeight,
            pixelRatio: 2,
            style: {
                width: String(imageWidth),
                height: String(imageHeight),
                transform: `translate(${-bounds.x}px, ${-bounds.y}px) scale(1)`,
            },
        }).then((dataUrl) => {
            downloadImage(dataUrl, cleanEntityName);
        });
    };

    return (
        <StyledPanelButton
            type="text"
            onClick={() => {
                getPreviewImage();
            }}
        >
            <CameraOutlined />
            {showExpandedText ? 'Screenshot' : null}
        </StyledPanelButton>
    );
}
