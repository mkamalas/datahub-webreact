import React from 'react';
import { Link } from 'react-router-dom';
import { Avatar, Space } from 'antd';
import { CorpUser } from '../../../types.generated';
import getAvatarColor from '../../shared/avatar/getAvatarColor';
import { ANTD_GRAY } from '../../entity/shared/constants';

interface HeaderUserAvatarProps {
    user: CorpUser | undefined;
    visible?: boolean;
}

export const HeaderUserAvatar: React.FC<HeaderUserAvatarProps> = ({ user, visible=true }) => {
    const WHITE = '#FFFFFF';
    const BLACK = '#000000';
    const MIN_CONTRAST_RATIO = 4.5;
    
    // Calculate contrast ratio between two colors based on their luminance.
    // A contrast ratio of at least 4.5:1 is recommended for text readability (WCAG guidelines).
    const getContrastRatio = (color1: string, color2: string): number => {
        const luminance = (color: string) => {
            const r = parseInt(color.slice(1, 3), 16); // Extract RED
            const g = parseInt(color.slice(3, 5), 16); // Extract GREEN
            const b = parseInt(color.slice(5, 7), 16); // Extract BLUE
            const [rNorm, gNorm, bNorm] = [r, g, b].map((c) => {
                const cNorm = c / 255;
                // Apply the sRGB gamma correction formula to convert the normalized color value (cNorm) 
                // into linear luminance. For low values (cNorm <= 0.03928), use the linear formula (cNorm / 12.92). 
                // For higher values, apply the non-linear formula (((cNorm + 0.055) / 1.055) ** 2.4).
                return cNorm <= 0.03928 ? cNorm / 12.92 : ((cNorm + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * rNorm + 0.7152 * gNorm + 0.0722 * bNorm;
        };
    
        const lum1 = luminance(color1);
        const lum2 = luminance(color2);
        return (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
    };

    // Adjust color brightness (positive for lighten, negative for darken)
    const adjustColorBrightness = (color: string, amount: number): string => {
        // Ensure the red component (r) is within the valid range (0–255) after adjusting brightness
        const r = Math.min(255, Math.max(0, parseInt(color.slice(1, 3), 16) + amount));
        // Ensure the green component (g) is within the valid range (0–255) after adjusting brightness
        const g = Math.min(255, Math.max(0, parseInt(color.slice(3, 5), 16) + amount));
        // Ensure the blue component (b) is within the valid range (0–255) after adjusting brightness
        const b = Math.min(255, Math.max(0, parseInt(color.slice(5, 7), 16) + amount));
        return `#${[r, g, b]
            .map((c) => c.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()}`;
    };

    const lname = user?.properties?.lastName ?? '';
    const fname = user?.properties?.firstName ?? '';
    const initial = lname?.charAt(0).toUpperCase() || fname?.charAt(0).toUpperCase();
    let avatarColor = getAvatarColor(user?.properties?.displayName ?? '');
    const userProfile = `/user/${user?.urn}/owner of`;

    if ([WHITE, BLACK].includes(avatarColor.toLowerCase())) {
        avatarColor = ANTD_GRAY[7]; // Set to gray if black or white
    }

    // Ensure sufficient background contrast with WHITE text color
    // Adhering to WCAG minimum
    if (getContrastRatio(avatarColor, WHITE) < MIN_CONTRAST_RATIO) {
        avatarColor = adjustColorBrightness(avatarColor, -50); // Darken the color
    }

    return visible && initial ? (
        <Space size={16} style = { {paddingLeft: '2px', paddingRight: '5px'} }>
            <Link to={userProfile} style={{ textDecoration: 'none' }} id="header-avatar">
                <Avatar style={{ backgroundColor: avatarColor, color: WHITE }}>
                    {initial}
                </Avatar>
            </Link>
        </Space>
    ) : (
        <></>
    );
};
