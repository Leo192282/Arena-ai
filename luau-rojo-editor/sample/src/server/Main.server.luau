-- API Roblox tersedia saat game dijalankan lewat Play di Roblox Studio.
local ReplicatedStorage = game:GetService('ReplicatedStorage')
local Greeting = require(ReplicatedStorage:WaitForChild('Shared'):WaitForChild('Greeting'))
print(Greeting.message('server'))
